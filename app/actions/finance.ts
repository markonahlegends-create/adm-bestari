"use server";

import { act } from "@/lib/actionResult";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run, get, all, tx, logActivity } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { journalForTransaction, deleteJournalsBySource, postJournal, journalForAssetPurchase, monthlyDepreciation, accountBalances, profitLoss, balanceSheet, cashFlow } from "@/lib/accounting";
import { addDays, addMonths } from "@/lib/dates";
import { formatRp } from "@/lib/format";

// ── Transaksi kas & bank (pendapatan lain / beban)
async function saveTransaction_impl(input: {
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
  const txBrand = String(input.brand || "");
  const txPayMethod = String(input.payment_method || "");
  const txRef = String(input.reference || "");
  const txDesc = String(input.description || "");
  if (amount <= 0) throw new Error("Jumlah transaksi harus lebih dari nol.");
  if (!input.trx_date) throw new Error("Tanggal transaksi wajib diisi.");
  if (input.kind !== "income" && input.kind !== "expense") throw new Error("Jenis transaksi tidak dikenal.");
  const catRow = await get<{ id: number }>("SELECT id FROM accounts WHERE code = ?", input.category);
  if (!catRow) throw new Error("Akun beban/pendapatan tidak ditemukan.");
  const cashRow = await get<{ id: number }>("SELECT id FROM accounts WHERE code = ?", input.account_code);
  if (!cashRow) throw new Error("Akun kas/bank tidak ditemukan.");
  let id = input.id ?? 0;
  let trxNo = "";
  if (id) {
    const old = await get<{ trx_no: string; doc_id: number | null }>("SELECT trx_no, doc_id FROM transactions WHERE id = ?", id);
    if (!old) throw new Error("Transaksi tidak ditemukan.");
    trxNo = old.trx_no;
    if (old.doc_id) {
      throw new Error("Transaksi pembayaran invoice tidak dapat diubah dari halaman ini. Ubah melalui dokumen invoice.");
    }
    await run(
      `UPDATE transactions SET kind=?, trx_date=?, brand=?, contact_id=?, category=?, account_code=?, amount=?, payment_method=?, reference=?, description=? WHERE id=?`,
      input.kind, input.trx_date, txBrand, input.contact_id, input.category, input.account_code, amount, txPayMethod, txRef, txDesc, id
    );
  } else {
    const key = `TRX-${year}`;
    const used = await all<{ trx_no: string }>("SELECT trx_no FROM transactions WHERE trx_no LIKE ?", `${key}-%`);
    let maxUsed = 0;
    for (const r of used) {
      const tail = Number(String(r.trx_no).slice(key.length + 1));
      if (Number.isFinite(tail) && tail > maxUsed) maxUsed = tail;
    }
    trxNo = `${key}-${String(maxUsed + 1).padStart(4, "0")}`;
    const r = await run(
      `INSERT INTO transactions (kind, trx_no, trx_date, brand, contact_id, category, account_code, amount, payment_method, reference, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.kind, trxNo, input.trx_date, txBrand, input.contact_id, input.category, input.account_code, amount, txPayMethod, txRef, txDesc, new Date().toISOString()
    );
    id = r.lastInsertRowid;
  }
  await journalForTransaction({ id, kind: input.kind, trx_no: trxNo, trx_date: input.trx_date, account_code: input.account_code, category: input.category, amount, description: txDesc });
  await logActivity(session.username, input.id ? "ubah transaksi" : "catat transaksi", trxNo);
  revalidatePath("/dashboard");
  revalidatePath("/keuangan/transaksi");
}

async function deleteTransaction_impl(id: number) {
  const session = await requireSession();
  const trx = await get<{ trx_no: string; doc_id: number | null }>("SELECT trx_no, doc_id FROM transactions WHERE id = ?", id);
  if (!trx) return;
  if (trx.doc_id) {
    // transaksi hasil pembayaran dokumen: hapus payment & jurnalnya
    await deleteJournalsBySource("payment", trx.doc_id);
    await run("DELETE FROM payments WHERE id = ?", trx.doc_id);
    await run("UPDATE documents SET paid = MAX(0, paid - COALESCE((SELECT amount FROM transactions WHERE id = ?), 0)) WHERE id = (SELECT document_id FROM payments WHERE id = ?)", id, trx.doc_id);
  } else {
    await deleteJournalsBySource("transaction", id);
  }
  await run("DELETE FROM transactions WHERE id = ?", id);
  await logActivity(session.username, "hapus transaksi", trx.trx_no);
  revalidatePath("/dashboard");
  revalidatePath("/keuangan/transaksi");
}

// ── Bagan akun
async function saveAccount_impl(input: { id?: number; code: string; name: string; type: string; normal: string; group_name: string; is_cash?: boolean; opening_balance?: number }) {
  const session = await requireSession();
  if (session.role === "staff") throw new Error("Hanya admin yang dapat mengubah bagan akun.");
  const code = String(input.code || "").trim();
  const name = String(input.name || "").trim();
  if (!code || !name) throw new Error("Kode dan nama akun wajib diisi.");
  if (!["aset", "kewajiban", "ekuitas", "pendapatan", "beban"].includes(input.type)) throw new Error("Tipe akun tidak valid.");
  if (!["debit", "kredit"].includes(input.normal)) throw new Error("Saldo normal tidak valid.");
  const grp = String(input.group_name || "");
  if (input.id) {
    const current = await get<{ id: number }>("SELECT id FROM accounts WHERE id = ?", input.id);
    if (!current) throw new Error("Akun tidak ditemukan.");
    const clash = await get<{ id: number }>("SELECT id FROM accounts WHERE code = ? AND id <> ?", code, input.id);
    if (clash) throw new Error(`Kode akun ${code} sudah dipakai akun lain.`);
    if (input.opening_balance !== undefined && Number.isFinite(Number(input.opening_balance))) {
      await run("UPDATE accounts SET code=?, name=?, type=?, normal=?, group_name=?, is_cash=?, opening_balance=? WHERE id=?",
        code, name, input.type, input.normal, grp, input.is_cash ? 1 : 0, Number(input.opening_balance) || 0, input.id);
    } else {
      await run("UPDATE accounts SET code=?, name=?, type=?, normal=?, group_name=?, is_cash=? WHERE id=?", code, name, input.type, input.normal, grp, input.is_cash ? 1 : 0, input.id);
    }
    // Jika kode akun berubah dan akun belum punya mutasi, ikut pindahkan referensi akun pada produk (jika ada)
  } else {
    const exists = await get<{ id: number }>("SELECT id FROM accounts WHERE code = ?", code);
    if (exists) throw new Error(`Kode akun ${code} sudah dipakai.`);
    await run("INSERT INTO accounts (code, name, type, normal, group_name, is_cash, opening_balance, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)", code, name, input.type, input.normal, grp, input.is_cash ? 1 : 0, Number(input.opening_balance) || 0);
  }
  await logActivity(session.username, input.id ? "ubah akun" : "tambah akun", `${code} ${name}`);
  revalidatePath("/keuangan/akun");
}

async function deleteAccount_impl(id: number) {
  const session = await requireSession();
  if (session.role === "staff") throw new Error("Hanya admin yang dapat menghapus bagan akun.");
  const acct = await get<{ id: number; code: string; name: string; system: number }>("SELECT id, code, name, system FROM accounts WHERE id = ?", id);
  if (!acct) throw new Error("Akun tidak ditemukan.");
  if (acct.system) throw new Error("Akun bawaan sistem tidak dapat dihapus. Nonaktifkan saja.");
  const used = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM journal_lines WHERE account_code = ?", acct.code))?.c ?? 0;
  if (used > 0) throw new Error("Akun sudah memiliki mutasi jurnal sehingga tidak dapat dihapus. Nonaktifkan saja.");
  const usedTrx = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM transactions WHERE account_code = ? OR category = ?", acct.code, acct.code))?.c ?? 0;
  if (usedTrx > 0) throw new Error("Akun dipakai pada transaksi kas & bank sehingga tidak dapat dihapus. Nonaktifkan saja.");
  const usedProd = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM assets WHERE account_code = ?", acct.code))?.c ?? 0;
  if (usedProd > 0) throw new Error("Akun dipakai pada data aset tetap sehingga tidak dapat dihapus.");
  await run("DELETE FROM accounts WHERE id = ?", id);
  await logActivity(session.username, "hapus akun", `${acct.code} ${acct.name}`);
  revalidatePath("/keuangan/akun");
}

// ── Jurnal umum manual
async function saveManualJournal_impl(input: { je_date: string; memo: string; ref: string; lines: { account_code: string; debit: number; credit: number; memo: string }[] }) {
  const session = await requireSession();
  const lines = (input.lines || []).filter((l) => Number(l.debit) > 0 || Number(l.credit) > 0);
  if (lines.length < 2) throw new Error("Jurnal membutuhkan minimal dua baris.");
  if (!input.je_date) throw new Error("Tanggal jurnal wajib diisi.");
  for (const l of lines) {
    const acct = await get<{ id: number }>("SELECT id FROM accounts WHERE code = ?", l.account_code);
    if (!acct) throw new Error(`Akun ${l.account_code || "(kosong)"} tidak ditemukan.`);
  }
  const id = await postJournal({ je_date: input.je_date, memo: input.memo || "Jurnal manual", ref: input.ref, source: "manual", lines });
  await logActivity(session.username, "jurnal manual", input.memo);
  revalidatePath("/keuangan/jurnal");
  return { id };
}

async function deleteManualJournal_impl(id: number) {
  const session = await requireSession();
  const j = await get<{ source: string; je_no: string }>("SELECT source, je_no FROM journals WHERE id = ?", id);
  if (!j) return;
  if (j.source !== "manual") throw new Error("Jurnal otomatis dari dokumen tidak dapat dihapus dari sini. Hapus/ubah dokumen sumbernya.");
  await run("DELETE FROM journal_lines WHERE journal_id = ?", id);
  await run("DELETE FROM journals WHERE id = ?", id);
  await logActivity(session.username, "hapus jurnal", j.je_no);
  revalidatePath("/keuangan/jurnal");
}

// ── Aset tetap
async function saveAsset_impl(input: { id?: number; name: string; category: string; purchase_date: string; cost: number; salvage: number; life_months: number; account_code: string; notes: string }) {
  const session = await requireSession();
  const name = String(input.name || "").trim();
  if (!name) throw new Error("Nama aset wajib diisi.");
  if (!input.purchase_date) throw new Error("Tanggal perolehan wajib diisi.");
  const cost = Number(input.cost) || 0;
  if (cost <= 0) throw new Error("Harga perolehan harus lebih dari nol.");
  const salvage = Math.max(0, Number(input.salvage) || 0);
  if (salvage >= cost) throw new Error("Nilai residu harus lebih kecil dari harga perolehan.");
  const life = Math.max(1, Number(input.life_months) || 48);
  const assetCat = String(input.category || "Peralatan Kantor");
  const assetNotes = String(input.notes || "");
  const acctRow = await get<{ id: number }>("SELECT id FROM accounts WHERE code = ?", input.account_code);
  if (!acctRow) throw new Error("Akun aset tidak ditemukan.");
  if (input.id) {
    const old = await get<{ id: number; name: string }>("SELECT id, name FROM assets WHERE id = ?", input.id);
    if (!old) throw new Error("Aset tidak ditemukan.");
    await run("UPDATE assets SET name=?, category=?, purchase_date=?, cost=?, salvage=?, life_months=?, account_code=?, notes=? WHERE id=?",
      name, assetCat, input.purchase_date, cost, salvage, life, input.account_code, assetNotes, input.id);
    // Selaraskan jurnal perolehan dengan data terbaru
    await journalForAssetPurchase({ id: input.id, name, purchase_date: input.purchase_date, cost, account_code: input.account_code });
    await logActivity(session.username, "ubah aset", name);
  } else {
    const r = await run(
      "INSERT INTO assets (name, category, purchase_date, cost, salvage, life_months, account_code, notes, dep_months, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1)",
      name, assetCat, input.purchase_date, cost, salvage, life, input.account_code, assetNotes
    );
    await journalForAssetPurchase({ id: r.lastInsertRowid, name, purchase_date: input.purchase_date, cost, account_code: input.account_code });
    await logActivity(session.username, "tambah aset", name);
  }
  revalidatePath("/keuangan/aset");
  revalidatePath("/dashboard");
}

async function deleteAsset_impl(id: number) {
  const session = await requireSession();
  const asset = await get<{ name: string }>("SELECT name FROM assets WHERE id = ?", id);
  await deleteJournalsBySource("asset", id);
  // Hapus juga seluruh jurnal penyusutan milik aset ini (source_id = id*1000 + urutan bulan)
  const dep = await all<{ source_id: number }>("SELECT source_id FROM journals WHERE source = 'depreciation' AND source_id BETWEEN ? AND ?", id * 1000, id * 1000 + 999);
  for (const d of dep) await deleteJournalsBySource("depreciation", d.source_id);
  await run("DELETE FROM assets WHERE id = ?", id);
  await logActivity(session.username, "hapus aset", asset?.name ?? String(id));
  revalidatePath("/keuangan/aset");
  revalidatePath("/dashboard");
}

async function runDepreciation_impl(assetId: number, months = 1) {
  const session = await requireSession();
  const asset = await get<{ id: number; name: string; purchase_date: string; cost: number; salvage: number; life_months: number; dep_months: number }>("SELECT * FROM assets WHERE id = ?", assetId);
  if (!asset) throw new Error("Aset tidak ditemukan.");
  const remaining = asset.life_months - asset.dep_months;
  const steps = Math.min(months, remaining);
  if (steps <= 0) throw new Error("Aset sudah disusutkan penuh.");
  const perMonth = monthlyDepreciation(asset);
  for (let i = 0; i < steps; i++) {
    const monthIndex = asset.dep_months + i + 1;
    const jeDate = addMonths(asset.purchase_date, monthIndex);
    const existing = await get<{ id: number }>("SELECT id FROM journals WHERE source = 'depreciation' AND source_id = ?", asset.id * 1000 + asset.dep_months + i);
    if (existing) continue;
    await postJournal({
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
  await run("UPDATE assets SET dep_months = dep_months + ? WHERE id = ?", steps, assetId);
  await logActivity(session.username, "penyusutan aset", asset.name);
  revalidatePath("/keuangan/aset");
  revalidatePath("/dashboard");
  return { posted: perMonth * steps };
}

// ── Tutup buku / jurnal penyesuaian laba ke laba ditahan
async function closeYear_impl(year: string) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat menutup tahun buku.");
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const existing = await get<{ id: number }>("SELECT id FROM journals WHERE source = 'closing' AND ref = ?", `CLOSE-${year}`);
  if (existing) throw new Error(`Tahun buku ${year} sudah ditutup.`);
  const pl = await profitLoss(from, to);
  const net = pl.netProfit;
  if (Math.abs(net) < 0.01) throw new Error("Tidak ada laba/rugi untuk ditutup.");
  const lines: { account_code: string; debit: number; credit: number; memo: string }[] = [];
  // Tutup akun pendapatan (debit) dan beban (kredit) ke Laba Ditahan
  for (const r of pl.revenue) lines.push({ account_code: r.code, debit: r.amount, credit: 0, memo: `Penutupan ${year}` });
  for (const r of [...pl.cogs, ...pl.opex]) lines.push({ account_code: r.code, debit: 0, credit: r.amount, memo: `Penutupan ${year}` });
  if (net >= 0) lines.push({ account_code: "31200", debit: 0, credit: net, memo: `Laba ${year} → laba ditahan` });
  else lines.push({ account_code: "31200", debit: -net, credit: 0, memo: `Rugi ${year} → laba ditahan` });
  await postJournal({ je_date: to, memo: `Jurnal penutup tahun buku ${year}`, ref: `CLOSE-${year}`, source: "closing", lines });
  await logActivity(session.username, "tutup buku", year);
  revalidatePath("/laporan");
  return { net };
}

// ── Realisasi anggaran iklan → invoice (dipakai modul iklan)
async function markAllOverdue_impl() {
  await requireSession();
  const today = new Date().toISOString().slice(0, 10);
  await run(`UPDATE documents SET status = 'jatuh_tempo' WHERE kind = 'invoice' AND status IN ('terkirim','sebagian') AND due_date <> '' AND due_date < ? AND paid + 0.5 < total`, today);
  revalidatePath("/dashboard");
}

// ── Ekspor data JSON (backup)
async function exportBackup_impl(): Promise<string> {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengunduh cadangan.");
  const tables = ["company", "brands", "contacts", "products", "accounts", "taxes", "documents", "payments", "transactions", "journals", "journal_lines", "letters", "assets", "ledgers", "ad_slots", "packages", "ad_deals", "settings"];
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), version: 1 };
  for (const t of tables) out[t] = await all(`SELECT * FROM ${t}`);
  return JSON.stringify(out, null, 1);
}

// ── Ekspor aksi terbungkus: hasil selalu {{ ok, data|error }} agar pesan error tampil di UI
export async function saveTransaction(...args: Parameters<typeof saveTransaction_impl>) {
  return act(() => saveTransaction_impl(...args));
}

export async function deleteTransaction(...args: Parameters<typeof deleteTransaction_impl>) {
  return act(() => deleteTransaction_impl(...args));
}

export async function saveAccount(...args: Parameters<typeof saveAccount_impl>) {
  return act(() => saveAccount_impl(...args));
}

export async function deleteAccount(...args: Parameters<typeof deleteAccount_impl>) {
  return act(() => deleteAccount_impl(...args));
}

export async function saveManualJournal(...args: Parameters<typeof saveManualJournal_impl>) {
  return act(() => saveManualJournal_impl(...args));
}

export async function deleteManualJournal(...args: Parameters<typeof deleteManualJournal_impl>) {
  return act(() => deleteManualJournal_impl(...args));
}

export async function saveAsset(...args: Parameters<typeof saveAsset_impl>) {
  return act(() => saveAsset_impl(...args));
}

export async function deleteAsset(...args: Parameters<typeof deleteAsset_impl>) {
  return act(() => deleteAsset_impl(...args));
}

export async function runDepreciation(...args: Parameters<typeof runDepreciation_impl>) {
  return act(() => runDepreciation_impl(...args));
}

export async function closeYear(...args: Parameters<typeof closeYear_impl>) {
  return act(() => closeYear_impl(...args));
}

export async function markAllOverdue(...args: Parameters<typeof markAllOverdue_impl>) {
  return act(() => markAllOverdue_impl(...args));
}

export async function exportBackup(...args: Parameters<typeof exportBackup_impl>) {
  return act(() => exportBackup_impl(...args));
}
