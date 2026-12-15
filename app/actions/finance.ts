"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run, get, all, tx, logActivity } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { journalForTransaction, deleteJournalsBySource, postJournal, journalForAssetPurchase, monthlyDepreciation, accountBalances, profitLoss, balanceSheet, cashFlow } from "@/lib/accounting";
import { addDays, addMonths } from "@/lib/dates";
import { formatRp } from "@/lib/format";

// ── Transaksi kas & bank (pendapatan lain / beban)
export async function saveTransaction(input: {
  id?: number;
  kind: "income" | "expense";
  trx_date: string;
  brand: string;
  contact_id: number | null;
  category: string;
  account_code: string;
  amount: number;
  payment_method: string;
  reference: string;
  description: string;
}) {
  const session = await requireSession();
  const year = (input.trx_date || new Date().toISOString()).slice(0, 4);
  const amount = Number(input.amount) || 0;
  if (amount <= 0) throw new Error("Jumlah transaksi harus lebih dari nol.");
  let id = input.id ?? 0;
  let trxNo = "";
  if (id) {
    const old = get<{ trx_no: string; doc_id: number | null }>("SELECT trx_no, doc_id FROM transactions WHERE id = ?", id);
    if (!old) throw new Error("Transaksi tidak ditemukan.");
    trxNo = old.trx_no;
    if (old.doc_id) {
      throw new Error("Transaksi pembayaran invoice tidak dapat diubah dari halaman ini. Ubah melalui dokumen invoice.");
    }
    run(
      `UPDATE transactions SET kind=?, trx_date=?, brand=?, contact_id=?, category=?, account_code=?, amount=?, payment_method=?, reference=?, description=? WHERE id=?`,
      input.kind, input.trx_date, input.brand, input.contact_id, input.category, input.account_code, amount, input.payment_method, input.reference, input.description, id
    );
  } else {
    const key = `TRX-${year}`;
    const used = all<{ trx_no: string }>("SELECT trx_no FROM transactions WHERE trx_no LIKE ?", `${key}-%`);
    let maxUsed = 0;
    for (const r of used) {
      const tail = Number(String(r.trx_no).slice(key.length + 1));
      if (Number.isFinite(tail) && tail > maxUsed) maxUsed = tail;
    }
    trxNo = `${key}-${String(maxUsed + 1).padStart(4, "0")}`;
    const r = run(
      `INSERT INTO transactions (kind, trx_no, trx_date, brand, contact_id, category, account_code, amount, payment_method, reference, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.kind, trxNo, input.trx_date, input.brand, input.contact_id, input.category, input.account_code, amount, input.payment_method, input.reference, input.description, new Date().toISOString()
    );
    id = r.lastInsertRowid;
  }
  journalForTransaction({ id, kind: input.kind, trx_no: trxNo, trx_date: input.trx_date, account_code: input.account_code, category: input.category, amount, description: input.description });
  logActivity(session.username, input.id ? "ubah transaksi" : "catat transaksi", trxNo);
  revalidatePath("/dashboard");
  revalidatePath("/keuangan/transaksi");
}

export async function deleteTransaction(id: number) {
  const session = await requireSession();
  const trx = get<{ trx_no: string; doc_id: number | null }>("SELECT trx_no, doc_id FROM transactions WHERE id = ?", id);
  if (!trx) return;
  if (trx.doc_id) {
    // transaksi hasil pembayaran dokumen: hapus payment & jurnalnya
    deleteJournalsBySource("payment", trx.doc_id);
    run("DELETE FROM payments WHERE id = ?", trx.doc_id);
    run("UPDATE documents SET paid = MAX(0, paid - COALESCE((SELECT amount FROM transactions WHERE id = ?), 0)) WHERE id = (SELECT document_id FROM payments WHERE id = ?)", id, trx.doc_id);
  } else {
    deleteJournalsBySource("transaction", id);
  }
  run("DELETE FROM transactions WHERE id = ?", id);
  logActivity(session.username, "hapus transaksi", trx.trx_no);
  revalidatePath("/dashboard");
  revalidatePath("/keuangan/transaksi");
}

// ── Bagan akun
export async function saveAccount(input: { id?: number; code: string; name: string; type: string; normal: string; group_name: string; is_cash?: boolean; opening_balance?: number }) {
  const session = await requireSession();
  if (session.role === "staff") throw new Error("Hanya admin yang dapat mengubah bagan akun.");
  const code = String(input.code || "").trim();
  const name = String(input.name || "").trim();
  if (!code || !name) throw new Error("Kode dan nama akun wajib diisi.");
  if (input.id) {
    run("UPDATE accounts SET code=?, name=?, type=?, normal=?, group_name=?, is_cash=? WHERE id=?", code, name, input.type, input.normal, input.group_name, input.is_cash ? 1 : 0, input.id);
  } else {
    const exists = get<{ id: number }>("SELECT id FROM accounts WHERE code = ?", code);
    if (exists) throw new Error(`Kode akun ${code} sudah dipakai.`);
    run("INSERT INTO accounts (code, name, type, normal, group_name, is_cash, opening_balance, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)", code, name, input.type, input.normal, input.group_name, input.is_cash ? 1 : 0, Number(input.opening_balance) || 0);
  }
  logActivity(session.username, input.id ? "ubah akun" : "tambah akun", `${code} ${name}`);
  revalidatePath("/keuangan/akun");
}

export async function deleteAccount(id: number) {
  const session = await requireSession();
  const used = get<{ c: number }>("SELECT COUNT(*) AS c FROM journal_lines WHERE account_code = (SELECT code FROM accounts WHERE id = ?)", id)?.c ?? 0;
  if (used > 0) throw new Error("Akun sudah memiliki mutasi jurnal sehingga tidak dapat dihapus. Nonaktifkan saja.");
  run("DELETE FROM accounts WHERE id = ? AND system = 0", id);
  logActivity(session.username, "hapus akun", String(id));
  revalidatePath("/keuangan/akun");
}

// ── Jurnal umum manual
export async function saveManualJournal(input: { je_date: string; memo: string; ref: string; lines: { account_code: string; debit: number; credit: number; memo: string }[] }) {
  const session = await requireSession();
  const lines = (input.lines || []).filter((l) => Number(l.debit) > 0 || Number(l.credit) > 0);
  if (lines.length < 2) throw new Error("Jurnal membutuhkan minimal dua baris.");
  const id = postJournal({ je_date: input.je_date, memo: input.memo, ref: input.ref, source: "manual", lines });
  logActivity(session.username, "jurnal manual", input.memo);
  revalidatePath("/keuangan/jurnal");
  return { id };
}

export async function deleteManualJournal(id: number) {
  const session = await requireSession();
  const j = get<{ source: string; je_no: string }>("SELECT source, je_no FROM journals WHERE id = ?", id);
  if (!j) return;
  if (j.source !== "manual") throw new Error("Jurnal otomatis dari dokumen tidak dapat dihapus dari sini. Hapus/ubah dokumen sumbernya.");
  run("DELETE FROM journal_lines WHERE journal_id = ?", id);
  run("DELETE FROM journals WHERE id = ?", id);
  logActivity(session.username, "hapus jurnal", j.je_no);
  revalidatePath("/keuangan/jurnal");
}

// ── Aset tetap
export async function saveAsset(input: { id?: number; name: string; category: string; purchase_date: string; cost: number; salvage: number; life_months: number; account_code: string; notes: string }) {
  await requireSession();
  if (input.id) {
    run("UPDATE assets SET name=?, category=?, purchase_date=?, cost=?, salvage=?, life_months=?, account_code=?, notes=? WHERE id=?",
      input.name, input.category, input.purchase_date, Number(input.cost) || 0, Number(input.salvage) || 0, Number(input.life_months) || 48, input.account_code, input.notes, input.id);
  } else {
    const r = run(
      "INSERT INTO assets (name, category, purchase_date, cost, salvage, life_months, account_code, notes, dep_months, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1)",
      input.name, input.category, input.purchase_date, Number(input.cost) || 0, Number(input.salvage) || 0, Number(input.life_months) || 48, input.account_code, input.notes
    );
    journalForAssetPurchase({ id: r.lastInsertRowid, name: input.name, purchase_date: input.purchase_date, cost: Number(input.cost) || 0, account_code: input.account_code });
  }
  revalidatePath("/keuangan/aset");
  revalidatePath("/dashboard");
}

export async function deleteAsset(id: number) {
  const session = await requireSession();
  const asset = get<{ name: string }>("SELECT name FROM assets WHERE id = ?", id);
  deleteJournalsBySource("asset", id);
  // Hapus juga seluruh jurnal penyusutan milik aset ini (source_id = id*1000 + urutan bulan)
  const dep = all<{ source_id: number }>("SELECT source_id FROM journals WHERE source = 'depreciation' AND source_id BETWEEN ? AND ?", id * 1000, id * 1000 + 999);
  for (const d of dep) deleteJournalsBySource("depreciation", d.source_id);
  run("DELETE FROM assets WHERE id = ?", id);
  logActivity(session.username, "hapus aset", asset?.name ?? String(id));
  revalidatePath("/keuangan/aset");
  revalidatePath("/dashboard");
}

export async function runDepreciation(assetId: number, months = 1) {
  const session = await requireSession();
  const asset = get<{ id: number; name: string; purchase_date: string; cost: number; salvage: number; life_months: number; dep_months: number }>("SELECT * FROM assets WHERE id = ?", assetId);
  if (!asset) throw new Error("Aset tidak ditemukan.");
  const remaining = asset.life_months - asset.dep_months;
  const steps = Math.min(months, remaining);
  if (steps <= 0) throw new Error("Aset sudah disusutkan penuh.");
  const perMonth = monthlyDepreciation(asset);
  for (let i = 0; i < steps; i++) {
    const monthIndex = asset.dep_months + i + 1;
    const jeDate = addMonths(asset.purchase_date, monthIndex);
    const existing = get<{ id: number }>("SELECT id FROM journals WHERE source = 'depreciation' AND source_id = ?", asset.id * 1000 + asset.dep_months + i);
    if (existing) continue;
    postJournal({
      je_date: jeDate > new Date().toISOString().slice(0, 10) ? new Date().toISOString().slice(0, 10) : jeDate,
      memo: `Penyusutan ${asset.name} (bulan ke-${monthIndex})`,
      source: "depreciation",
      source_id: asset.id * 1000 + asset.dep_months + i,
      lines: [
        { account_code: "62100", debit: perMonth, memo: asset.name },
        { account_code: "12900", credit: perMonth, memo: asset.name },
      ],
    });
  }
  run("UPDATE assets SET dep_months = dep_months + ? WHERE id = ?", steps, assetId);
  logActivity(session.username, "penyusutan aset", asset.name);
  revalidatePath("/keuangan/aset");
  revalidatePath("/dashboard");
  return { posted: perMonth * steps };
}

// ── Tutup buku / jurnal penyesuaian laba ke laba ditahan
export async function closeYear(year: string) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat menutup tahun buku.");
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const existing = get<{ id: number }>("SELECT id FROM journals WHERE source = 'closing' AND ref = ?", `CLOSE-${year}`);
  if (existing) throw new Error(`Tahun buku ${year} sudah ditutup.`);
  const pl = profitLoss(from, to);
  const net = pl.netProfit;
  if (Math.abs(net) < 0.01) throw new Error("Tidak ada laba/rugi untuk ditutup.");
  const lines: { account_code: string; debit: number; credit: number; memo: string }[] = [];
  // Tutup akun pendapatan (debit) dan beban (kredit) ke Laba Ditahan
  for (const r of pl.revenue) lines.push({ account_code: r.code, debit: r.amount, credit: 0, memo: `Penutupan ${year}` });
  for (const r of [...pl.cogs, ...pl.opex]) lines.push({ account_code: r.code, debit: 0, credit: r.amount, memo: `Penutupan ${year}` });
  if (net >= 0) lines.push({ account_code: "31200", debit: 0, credit: net, memo: `Laba ${year} → laba ditahan` });
  else lines.push({ account_code: "31200", debit: -net, credit: 0, memo: `Rugi ${year} → laba ditahan` });
  postJournal({ je_date: to, memo: `Jurnal penutup tahun buku ${year}`, ref: `CLOSE-${year}`, source: "closing", lines });
  logActivity(session.username, "tutup buku", year);
  revalidatePath("/laporan");
  return { net };
}

// ── Realisasi anggaran iklan → invoice (dipakai modul iklan)
export async function markAllOverdue() {
  await requireSession();
  const today = new Date().toISOString().slice(0, 10);
  run(`UPDATE documents SET status = 'jatuh_tempo' WHERE kind = 'invoice' AND status IN ('terkirim','sebagian') AND due_date <> '' AND due_date < ? AND paid + 0.5 < total`, today);
  revalidatePath("/dashboard");
}

// ── Ekspor data JSON (backup)
export async function exportBackup(): Promise<string> {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengunduh cadangan.");
  const tables = ["company", "brands", "contacts", "products", "accounts", "taxes", "documents", "payments", "transactions", "journals", "journal_lines", "letters", "assets", "ledgers", "ad_slots", "packages", "ad_deals", "settings"];
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), version: 1 };
  for (const t of tables) out[t] = all(`SELECT * FROM ${t}`);
  return JSON.stringify(out, null, 1);
}
