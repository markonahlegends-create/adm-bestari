import { all, get, run, tx, nextNumber } from "./db";
import {
  AR_ACCOUNT,
  AP_ACCOUNT,
  VAT_OUT_ACCOUNT,
  VAT_IN_ACCOUNT,
  COGS_ACCOUNT,
  SALES_ACCOUNT,
  CASH_ACCOUNTS,
  DEPRECIATION_EXPENSE,
  ACC_DEPRECIATION,
} from "./coa";
import type { InvoiceItem, JournalLine } from "./types";

// ─────────────────────────────────────────────────────────────
//  Mesin Akuntansi — Jurnal, Buku Besar, Laporan
// ─────────────────────────────────────────────────────────────

export interface JournalDraft {
  je_date: string;
  memo: string;
  ref?: string;
  source: string;
  source_id?: number | null;
  lines: { account_code: string; debit?: number; credit?: number; memo?: string }[];
}

export async function postJournal(draft: JournalDraft): Promise<number> {
  const lines = draft.lines.filter((l) => (Number(l.debit) || 0) !== 0 || (Number(l.credit) || 0) !== 0);
  if (lines.length < 2) throw new Error("Jurnal membutuhkan minimal dua baris berisi nilai.");
  const totalDebit = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const totalCredit = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  if (Math.abs(totalDebit - totalCredit) > 0.5) {
    throw new Error(`Jurnal tidak seimbang: debit ${totalDebit.toLocaleString("id-ID")} ≠ kredit ${totalCredit.toLocaleString("id-ID")}.`);
  }
  const no = `JU-${await nextNumber("JU", 5)}`;
  const res = await run(
    "INSERT INTO journals (je_no, je_date, memo, ref, source, source_id, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'posted', ?)",
    no,
    draft.je_date,
    draft.memo,
    draft.ref ?? "",
    draft.source,
    draft.source_id ?? null,
    new Date().toISOString()
  );
  const journalId = res.lastInsertRowid;
  for (const l of lines) {
    await run(
      "INSERT INTO journal_lines (journal_id, account_code, debit, credit, memo) VALUES (?, ?, ?, ?, ?)",
      journalId,
      l.account_code,
      Math.round((Number(l.debit) || 0) * 100) / 100,
      Math.round((Number(l.credit) || 0) * 100) / 100,
      l.memo ?? ""
    );
  }
  return journalId;
}

export async function deleteJournalsBySource(source: string, sourceId: number) {
  const rows = await all<{ id: number }>("SELECT id FROM journals WHERE source = ? AND source_id = ?", source, sourceId);
  for (const r of rows) {
    await run("DELETE FROM journal_lines WHERE journal_id = ?", r.id);
    await run("DELETE FROM journals WHERE id = ?", r.id);
  }
}

export async function accountName(code: string): Promise<string> {
  return (await get<{ name: string }>("SELECT name FROM accounts WHERE code = ?", code))?.name ?? code;
}

export function computeItemTotals(items: InvoiceItem[]) {
  let subtotal = 0;
  let discount = 0;
  let tax = 0;
  for (const it of items) {
    const qty = Number(it.qty) || 0;
    const price = Number(it.price) || 0;
    const lineGross = qty * price;
    const lineDiscount = Math.min(Number(it.discount) || 0, lineGross);
    const lineNet = lineGross - lineDiscount;
    subtotal += lineGross;
    discount += lineDiscount;
    tax += (lineNet * (Number(it.tax_rate) || 0)) / 100;
  }
  const total = subtotal - discount + tax;
  return { subtotal: round(subtotal), discount_total: round(discount), tax_total: round(tax), total: round(total) };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

// ── Jurnal untuk dokumen penjualan ───────────────────────────
// Invoice terkirim: Dr Piutang / Cr Pendapatan + Cr PPN Keluaran
// Pembayaran:       Dr Kas/Bank / Cr Piutang
export async function journalForInvoice(doc: {
  id: number;
  doc_no: string;
  doc_date: string;
  total: number;
  tax_total: number;
  items: InvoiceItem[];
  brand?: string;
}) {
  await deleteJournalsBySource("invoice", doc.id);
  const net = doc.total - doc.tax_total;
  if (net <= 0 && doc.tax_total <= 0) return;
  const lines: JournalDraft["lines"] = [
    { account_code: AR_ACCOUNT, debit: doc.total, memo: `Piutang ${doc.doc_no}` },
  ];
  // Kelompokkan pendapatan per akun
  const byAccount = new Map<string, number>();
  for (const it of doc.items) {
    const acct = it.account_code || SALES_ACCOUNT;
    const qty = Number(it.qty) || 0;
    const price = Number(it.price) || 0;
    const lineNet = qty * price - Math.min(Number(it.discount) || 0, qty * price);
    byAccount.set(acct, (byAccount.get(acct) ?? 0) + lineNet);
  }
  for (const [acct, val] of byAccount) {
    if (val > 0) lines.push({ account_code: acct, credit: round(val), memo: `Pendapatan ${doc.doc_no}` });
  }
  if (doc.tax_total > 0) lines.push({ account_code: VAT_OUT_ACCOUNT, credit: doc.tax_total, memo: "PPN Keluaran" });
  await postJournal({ je_date: doc.doc_date, memo: `Invoice ${doc.doc_no}`, ref: doc.doc_no, source: "invoice", source_id: doc.id, lines });
}

export async function journalForPayment(payment: {
  id: number;
  document_id: number;
  pay_date: string;
  amount: number;
  account_code: string;
  method?: string;
}) {
  await deleteJournalsBySource("payment", payment.id);
  const doc = await get<{ doc_no: string; kind: string }>("SELECT doc_no, kind FROM documents WHERE id = ?", payment.document_id);
  if (!doc) return;
  if (doc.kind === "bill" || doc.kind === "po") {
    await postJournal({
      je_date: payment.pay_date,
      memo: `Pelunasan utang ${doc.doc_no}`,
      ref: doc.doc_no,
      source: "payment",
      source_id: payment.id,
      lines: [
        { account_code: AP_ACCOUNT, debit: payment.amount, memo: `Utang ${doc.doc_no}` },
        { account_code: payment.account_code, credit: payment.amount, memo: payment.method ?? "Kas/Bank" },
      ],
    });
  } else {
    await postJournal({
      je_date: payment.pay_date,
      memo: `Penerimaan pembayaran ${doc.doc_no}`,
      ref: doc.doc_no,
      source: "payment",
      source_id: payment.id,
      lines: [
        { account_code: payment.account_code, debit: payment.amount, memo: payment.method ?? "Kas/Bank" },
        { account_code: AR_ACCOUNT, credit: payment.amount, memo: `Pelunasan ${doc.doc_no}` },
      ],
    });
  }
}

// ── Jurnal transaksi kas (pendapatan lain / beban) ───────────
export async function journalForTransaction(t: {
  id: number;
  kind: "income" | "expense";
  trx_no: string;
  trx_date: string;
  account_code: string;
  category: string;
  amount: number;
  description?: string;
}) {
  await deleteJournalsBySource("transaction", t.id);
  if (t.kind === "expense") {
    await postJournal({
      je_date: t.trx_date,
      memo: t.description || `Beban ${t.category}`,
      ref: t.trx_no,
      source: "transaction",
      source_id: t.id,
      lines: [
        { account_code: t.category || "62900", debit: t.amount, memo: t.description || "Beban" },
        { account_code: t.account_code, credit: t.amount, memo: "Kas/Bank" },
      ],
    });
  } else {
    await postJournal({
      je_date: t.trx_date,
      memo: t.description || `Pendapatan ${t.category}`,
      ref: t.trx_no,
      source: "transaction",
      source_id: t.id,
      lines: [
        { account_code: t.account_code, debit: t.amount, memo: "Kas/Bank" },
        { account_code: t.category || "41900", credit: t.amount, memo: t.description || "Pendapatan" },
      ],
    });
  }
}

// ── Jurnal pembelian (bill) ──────────────────────────────────
export async function journalForBill(doc: {
  id: number;
  doc_no: string;
  doc_date: string;
  total: number;
  tax_total: number;
  items: InvoiceItem[];
}) {
  await deleteJournalsBySource("bill", doc.id);
  const lines: JournalDraft["lines"] = [];
  const byAccount = new Map<string, number>();
  for (const it of doc.items) {
    const acct = it.account_code || "61800";
    const qty = Number(it.qty) || 0;
    const price = Number(it.price) || 0;
    const lineNet = qty * price - Math.min(Number(it.discount) || 0, qty * price);
    byAccount.set(acct, (byAccount.get(acct) ?? 0) + lineNet);
  }
  for (const [acct, val] of byAccount) {
    if (val > 0) lines.push({ account_code: acct, debit: round(val), memo: `Pembelian ${doc.doc_no}` });
  }
  if (doc.tax_total > 0) lines.push({ account_code: VAT_IN_ACCOUNT, debit: doc.tax_total, memo: "PPN Masukan" });
  lines.push({ account_code: AP_ACCOUNT, credit: doc.total, memo: `Utang ${doc.doc_no}` });
  await postJournal({ je_date: doc.doc_date, memo: `Faktur Pembelian ${doc.doc_no}`, ref: doc.doc_no, source: "bill", source_id: doc.id, lines });
}

// ── Jurnal aset tetap (perolehan & penyusutan) ──────────────
export async function journalForAssetPurchase(asset: { id: number; name: string; purchase_date: string; cost: number; account_code: string }) {
  await deleteJournalsBySource("asset", asset.id);
  await postJournal({
    je_date: asset.purchase_date,
    memo: `Perolehan aset ${asset.name}`,
    source: "asset",
    source_id: asset.id,
    lines: [
      { account_code: asset.account_code, debit: asset.cost, memo: asset.name },
      { account_code: "11020", credit: asset.cost, memo: "Bank BCA" },
    ],
  });
}

// ── Saldo akun & laporan ─────────────────────────────────────
export async function accountBalances(asOf: string): Promise<Map<string, number>> {
  const rows = await all<{ account_code: string; debit: number; credit: number }>(
    `SELECT jl.account_code, SUM(jl.debit) AS debit, SUM(jl.credit) AS credit
       FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE j.status = 'posted' AND j.je_date <= ?
      GROUP BY jl.account_code`,
    asOf
  );
  const map = new Map<string, number>();
  const accounts = await all<{ code: string; normal: string; opening_balance: number }>("SELECT code, normal, opening_balance FROM accounts");
  for (const a of accounts) {
    const opening = a.normal === "debit" ? Number(a.opening_balance) : -Number(a.opening_balance);
    map.set(a.code, opening);
  }
  for (const r of rows) {
    map.set(r.account_code, (map.get(r.account_code) ?? 0) + Number(r.debit) - Number(r.credit));
  }
  return map;
}

export function signedBalance(code: string, normal: "debit" | "kredit", balances: Map<string, number>): number {
  const v = balances.get(code) ?? 0;
  return normal === "debit" ? v : -v;
}

export async function activityInRange(from: string, to: string): Promise<Map<string, { debit: number; credit: number }>> {
  const rows = await all<{ account_code: string; debit: number; credit: number }>(
    `SELECT jl.account_code, SUM(jl.debit) AS debit, SUM(jl.credit) AS credit
       FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE j.status = 'posted' AND j.je_date >= ? AND j.je_date <= ?
      GROUP BY jl.account_code`,
    from,
    to
  );
  const map = new Map<string, { debit: number; credit: number }>();
  for (const r of rows) map.set(r.account_code, { debit: Number(r.debit), credit: Number(r.credit) });
  return map;
}

export interface TrialBalanceRow {
  code: string;
  name: string;
  type: string;
  normal: string;
  debit: number;
  credit: number;
}

export async function trialBalance(asOf: string): Promise<{ rows: TrialBalanceRow[]; totalDebit: number; totalCredit: number }> {
  const balances = await accountBalances(asOf);
  const accounts = await all<{ code: string; name: string; type: string; normal: string }>(
    "SELECT code, name, type, normal FROM accounts WHERE active = 1 ORDER BY code"
  );
  const rows: TrialBalanceRow[] = accounts.map((a) => {
    const raw = balances.get(a.code) ?? 0;
    return {
      code: a.code,
      name: a.name,
      type: a.type,
      normal: a.normal,
      debit: raw > 0 ? round(raw) : 0,
      credit: raw < 0 ? round(-raw) : 0,
    };
  });
  const totalDebit = round(rows.reduce((s, r) => s + r.debit, 0));
  const totalCredit = round(rows.reduce((s, r) => s + r.credit, 0));
  return { rows, totalDebit, totalCredit };
}

export interface ProfitLossSection {
  code: string;
  name: string;
  group: string;
  amount: number;
  prev?: number;
}

export async function profitLoss(from: string, to: string) {
  const act = await activityInRange(from, to);
  const accounts = await all<{ code: string; name: string; type: string; group_name: string; normal: string }>(
    "SELECT code, name, type, group_name, normal FROM accounts WHERE active = 1 AND type IN ('pendapatan','beban') ORDER BY code"
  );
  const revenue: ProfitLossSection[] = [];
  const cogs: ProfitLossSection[] = [];
  const opex: ProfitLossSection[] = [];
  for (const a of accounts) {
    const m = act.get(a.code);
    if (!m) continue;
    const amount = a.normal === "kredit" ? m.credit - m.debit : m.debit - m.credit;
    if (Math.abs(amount) < 0.01) continue;
    const row = { code: a.code, name: a.name, group: a.group_name, amount: round(amount) };
    if (a.type === "pendapatan") revenue.push(row);
    else if (a.group_name === "Harga Pokok Penjualan") cogs.push(row);
    else opex.push(row);
  }
  const totalRevenue = round(revenue.reduce((s, r) => s + r.amount, 0));
  const totalCogs = round(cogs.reduce((s, r) => s + r.amount, 0));
  const grossProfit = round(totalRevenue - totalCogs);
  const totalOpex = round(opex.reduce((s, r) => s + r.amount, 0));
  const netProfit = round(grossProfit - totalOpex);
  return { revenue, cogs, opex, totalRevenue, totalCogs, grossProfit, totalOpex, netProfit };
}

export interface BalanceSheetSection {
  code: string;
  name: string;
  group: string;
  amount: number;
}

export async function balanceSheet(asOf: string, from?: string) {
  const balances = await accountBalances(asOf);
  const accounts = await all<{ code: string; name: string; type: string; group_name: string; normal: string }>(
    "SELECT code, name, type, group_name, normal FROM accounts WHERE active = 1 ORDER BY code"
  );
  const assets: BalanceSheetSection[] = [];
  const liabilities: BalanceSheetSection[] = [];
  const equity: BalanceSheetSection[] = [];
  const yearStart = `${asOf.slice(0, 4)}-01-01`;
  for (const a of accounts) {
    if (a.type === "pendapatan" || a.type === "beban") continue;
    const raw = balances.get(a.code) ?? 0;
    // raw = debit - kredit; aset disajikan positif di debit, kewajiban & ekuitas positif di kredit
    const amount = a.type === "aset" ? raw : -raw;
    if (Math.abs(amount) < 0.01) continue;
    const row = { code: a.code, name: a.name, group: a.group_name, amount: round(amount) };
    if (a.type === "aset") assets.push(row);
    else if (a.type === "kewajiban") liabilities.push(row);
    else equity.push(row);
  }
  const totalAssets = round(assets.reduce((s, r) => s + r.amount, 0));
  const totalLiabilities = round(liabilities.reduce((s, r) => s + r.amount, 0));
  const totalEquityBase = round(equity.reduce((s, r) => s + r.amount, 0));
  // Laba tahun-tahun sebelumnya (bila rentang data melewati tahun buku)
  const firstJournal = await get<{ d: string }>("SELECT MIN(je_date) AS d FROM journals WHERE status = 'posted'");
  let priorProfit = 0;
  if (firstJournal?.d && firstJournal.d < yearStart) {
    const prevTo = new Date(`${yearStart}T00:00:00Z`);
    prevTo.setUTCDate(prevTo.getUTCDate() - 1);
    priorProfit = round((await profitLoss(firstJournal.d, prevTo.toISOString().slice(0, 10))).netProfit);
  }
  const periodFrom = from || yearStart;
  const currentProfit = round((await profitLoss(periodFrom, asOf)).netProfit);
  const totalEquity = round(totalEquityBase + priorProfit + currentProfit);
  return {
    assets,
    liabilities,
    equity,
    totalAssets,
    totalLiabilities,
    totalEquityBase,
    priorProfit,
    currentProfit,
    totalEquity,
    totalLiabilitiesAndEquity: round(totalLiabilities + totalEquity),
  };
}

export interface CashFlowRow {
  label: string;
  amount: number;
}

export async function cashBalanceAsOf(date: string): Promise<number> {
  const op = await all<{ opening_balance: number }>("SELECT opening_balance FROM accounts WHERE is_cash = 1");
  let bal = op.reduce((s, a) => s + Number(a.opening_balance), 0);
  const row = await get<{ total: number }>(
    `SELECT COALESCE(SUM(jl.debit - jl.credit), 0) AS total
       FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE jl.account_code IN (${CASH_ACCOUNTS.map(() => "?").join(",")}) AND j.je_date <= ? AND j.status = 'posted'`,
    ...CASH_ACCOUNTS,
    date
  );
  return bal + Number(row?.total ?? 0);
}

export async function cashFlow(from: string, to: string) {
  // Metode langsung: mutasi akun kas/bank dalam rentang, dikelompokkan menurut akun lawan
  const rows = await all<{ je_date: string; debit: number; credit: number; journal_id: number }>(
    `SELECT j.je_date, jl.debit, jl.credit, jl.journal_id
       FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE j.status = 'posted' AND j.je_date >= ? AND j.je_date <= ? AND jl.account_code IN (${CASH_ACCOUNTS.map(() => "?").join(",")})
      ORDER BY j.je_date, jl.id`,
    from,
    to,
    ...CASH_ACCOUNTS
  );
  const operating = new Map<string, number>();
  const investing = new Map<string, number>();
  const financing = new Map<string, number>();
  for (const r of rows) {
    const net = Number(r.debit) - Number(r.credit);
    if (Math.abs(net) < 0.01) continue;
    const lines = await all<{ account_code: string; debit: number; credit: number }>(
      "SELECT account_code, debit, credit FROM journal_lines WHERE journal_id = ? AND account_code NOT IN (" +
        CASH_ACCOUNTS.map(() => "?").join(",") +
        ")",
      r.journal_id,
      ...CASH_ACCOUNTS
    );
    const counter = lines[0]?.account_code ?? "41900";
    const acct = await get<{ type: string; name: string }>("SELECT type, name FROM accounts WHERE code = ?", counter);
    let label = acct?.name ?? "Kas";
    let bucket = operating;
    if (acct?.type === "aset" && !counter.startsWith("11")) bucket = investing;
    if (acct?.type === "ekuitas") {
      bucket = financing;
      label = "Setoran / penarikan modal";
    }
    if (counter === "11020" || counter === "11010" || counter === "11030" || counter === "11040") label = "Mutasi antar kas & bank";
    bucket.set(label, (bucket.get(label) ?? 0) + net);
  }
  const prevDay = new Date(`${from}T00:00:00Z`);
  prevDay.setUTCDate(prevDay.getUTCDate() - 1);
  const opening = await cashBalanceAsOf(prevDay.toISOString().slice(0, 10));
  const closing = await cashBalanceAsOf(to);
  const toRows = (m: Map<string, number>): CashFlowRow[] =>
    [...m.entries()].map(([label, amount]) => ({ label, amount: round(amount) })).filter((r) => Math.abs(r.amount) > 0.01);
  const op = toRows(operating);
  const inv = toRows(investing);
  const fin = toRows(financing);
  return {
    opening: round(opening),
    operating: op,
    investing: inv,
    financing: fin,
    totalOperating: round(op.reduce((s, r) => s + r.amount, 0)),
    totalInvesting: round(inv.reduce((s, r) => s + r.amount, 0)),
    totalFinancing: round(fin.reduce((s, r) => s + r.amount, 0)),
    closing: round(closing),
  };
}

export async function cashBalanceBefore(date: string): Promise<number> {
  const prevDay = new Date(`${date}T00:00:00Z`);
  prevDay.setUTCDate(prevDay.getUTCDate() - 1);
  return await cashBalanceAsOf(prevDay.toISOString().slice(0, 10));
}

export async function cashBalance(asOf: string): Promise<number> {
  return await cashBalanceAsOf(asOf);
}

export async function cashAccountsBalances(asOf: string) {
  const balances = await accountBalances(asOf);
  const rows = await all<{ code: string; name: string; normal: string; opening_balance: number }>(
    "SELECT code, name, normal, opening_balance FROM accounts WHERE is_cash = 1 ORDER BY code"
  );
  return rows.map((a) => ({
    code: a.code,
    name: a.name,
    balance: round(a.normal === "debit" ? balances.get(a.code) ?? 0 : -(balances.get(a.code) ?? 0)),
  }));
}

export async function ledgerForAccount(code: string, from: string, to: string) {
  const acct = await get<{ normal: string; opening_balance: number }>("SELECT normal, opening_balance FROM accounts WHERE code = ?", code);
  const base = acct ? (acct.normal === "debit" ? Number(acct.opening_balance) : -Number(acct.opening_balance)) : 0;
  const priorRow = await get<{ total: number }>(
    `SELECT COALESCE(SUM(jl.debit - jl.credit), 0) AS total FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE jl.account_code = ? AND j.je_date < ? AND j.status = 'posted'`,
    code,
    from
  );
  const opening = base + Number(priorRow?.total ?? 0);
  const rows = await all<{ je_date: string; je_no: string; memo: string; ref: string; debit: number; credit: number }>(
    `SELECT j.je_date, j.je_no, j.memo, j.ref, jl.debit, jl.credit
       FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE jl.account_code = ? AND j.je_date >= ? AND j.je_date <= ? AND j.status = 'posted'
      ORDER BY j.je_date, j.id`,
    code,
    from,
    to
  );
  let running = opening;
  const lines = rows.map((r) => {
    running += Number(r.debit) - Number(r.credit);
    return { ...r, balance: round(running) };
  });
  return { opening: round(opening), lines, closing: round(running) };
}

// ── Utang / Piutang ──────────────────────────────────────────
export async function invoiceOutstanding(docId: number): Promise<number> {
  const doc = await get<{ total: number; paid: number }>("SELECT total, paid FROM documents WHERE id = ?", docId);
  if (!doc) return 0;
  return round(Number(doc.total) - Number(doc.paid));
}

export async function refreshDocPaid(docId: number) {
  const row = await get<{ total: number }>("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE document_id = ?", docId);
  const doc = await get<{ total: number; due_date: string; status: string }>("SELECT total, due_date, status FROM documents WHERE id = ?", docId);
  if (!doc) return;
  const paid = round(Number(row?.total ?? 0));
  let status = doc.status;
  if (["invoice", "bill", "quote"].includes((await get<{ kind: string }>("SELECT kind FROM documents WHERE id = ?", docId))?.kind ?? "")) {
    if (paid <= 0) status = doc.status === "sebagian" || doc.status === "lunas" ? "terkirim" : doc.status;
    else if (paid + 0.5 < Number(doc.total)) status = "sebagian";
    else status = "lunas";
  }
  await run("UPDATE documents SET paid = ?, status = ? WHERE id = ?", paid, status, docId);
}

export async function markOverdueInvoices() {
  const today = new Date().toISOString().slice(0, 10);
  await run(
    `UPDATE documents SET status = 'jatuh_tempo' WHERE kind = 'invoice' AND status IN ('terkirim','sebagian') AND due_date <> '' AND due_date < ? AND paid + 0.5 < total`,
    today
  );
}

export async function receivableSummary() {
  return await all<{ id: number; doc_no: string; doc_date: string; due_date: string; brand: string; contact_name: string; total: number; paid: number; outstanding: number; status: string; overdue_days: number }>(
    `SELECT d.id, d.doc_no, d.doc_date, d.due_date, d.brand, COALESCE(c.name, 'Umum') AS contact_name,
            d.total, d.paid, (d.total - d.paid) AS outstanding, d.status,
            CASE WHEN d.due_date <> '' THEN (CURRENT_DATE - d.due_date::date) ELSE 0 END AS overdue_days
       FROM documents d LEFT JOIN contacts c ON c.id = d.contact_id
      WHERE d.kind = 'invoice' AND d.status IN ('terkirim','sebagian','jatuh_tempo') AND d.total - d.paid > 0.5
      ORDER BY d.due_date ASC, d.doc_date ASC`
  );
}

export async function payableSummary() {
  return await all<{ id: number; doc_no: string; doc_date: string; due_date: string; brand: string; contact_name: string; total: number; paid: number; outstanding: number; status: string; overdue_days: number }>(
    `SELECT d.id, d.doc_no, d.doc_date, d.due_date, d.brand, COALESCE(c.name, 'Umum') AS contact_name,
            d.total, d.paid, (d.total - d.paid) AS outstanding, d.status,
            CASE WHEN d.due_date <> '' THEN (CURRENT_DATE - d.due_date::date) ELSE 0 END AS overdue_days
       FROM documents d LEFT JOIN contacts c ON c.id = d.contact_id
      WHERE d.kind = 'bill' AND d.status IN ('terkirim','sebagian','jatuh_tempo') AND d.total - d.paid > 0.5
      ORDER BY d.due_date ASC, d.doc_date ASC`
  );
}

// ── Persediaan ───────────────────────────────────────────────
export async function applyStockMove(productId: number | null | undefined, qtyDelta: number) {
  if (!productId) return;
  await run("UPDATE products SET stock = stock + ? WHERE id = ?", qtyDelta, productId);
}

// ── Aset Tetap: penyusutan garis lurus per bulan ─────────────
export function monthlyDepreciation(asset: { cost: number; salvage: number; life_months: number }): number {
  const life = Math.max(1, Number(asset.life_months) || 1);
  const base = Math.max(0, Number(asset.cost) - Number(asset.salvage));
  return round(base / life);
}

export function assetBookValue(asset: { purchase_date: string; cost: number; salvage: number; life_months: number; dep_months: number }): number {
  const dep = monthlyDepreciation(asset) * Math.min(asset.dep_months, asset.life_months);
  return round(Math.max(Number(asset.salvage), Number(asset.cost) - dep));
}

export async function depreciateAsset(assetId: number, monthsForward = 1) {
  const asset = await get<{ id: number; name: string; purchase_date: string; cost: number; salvage: number; life_months: number; dep_months: number }>(
    "SELECT * FROM assets WHERE id = ?",
    assetId
  );
  if (!asset) throw new Error("Aset tidak ditemukan.");
  const remaining = asset.life_months - asset.dep_months;
  const steps = Math.max(0, Math.min(monthsForward, remaining));
  if (steps === 0) return 0;
  const perMonth = monthlyDepreciation(asset);
  for (let i = 0; i < steps; i++) {
    const d = new Date(`${asset.purchase_date}T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() + asset.dep_months + 1);
    const jeDate = d.toISOString().slice(0, 10);
    await postJournal({
      je_date: jeDate,
      memo: `Penyusutan ${asset.name}`,
      source: "depreciation",
      source_id: asset.id * 1000 + asset.dep_months + i,
      lines: [
        { account_code: DEPRECIATION_EXPENSE, debit: perMonth, memo: asset.name },
        { account_code: ACC_DEPRECIATION, credit: perMonth, memo: asset.name },
      ],
    });
  }
  await run("UPDATE assets SET dep_months = dep_months + ? WHERE id = ?", steps, assetId);
  return perMonth * steps;
}
