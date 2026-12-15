"use server";

import { act } from "@/lib/actionResult";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run, get, all, tx } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { generateDocNo, log } from "@/lib/queries";
import {
  computeItemTotals,
  journalForInvoice,
  journalForBill,
  journalForPayment,
  deleteJournalsBySource,
  refreshDocPaid,
  postJournal,
} from "@/lib/accounting";
import type { InvoiceItem } from "@/lib/types";

export interface DocInput {
  id?: number;
  kind: string;
  brand: string;
  contact_id: number | null;
  doc_date: string;
  due_date: string;
  status: string;
  title: string;
  ref_no: string;
  items: InvoiceItem[];
  notes: string;
  terms: string;
  meta: Record<string, unknown>;
  source_id?: number | null;
}

const ACTIVE_STATUSES = ["terkirim", "sebagian", "lunas", "jatuh_tempo"];

function cleanItems(items: InvoiceItem[]): InvoiceItem[] {
  return (items || [])
    .filter((it) => (it.description || "").trim() !== "" || Number(it.price) > 0)
    .map((it) => ({
      description: String(it.description || "").trim(),
      qty: Number(it.qty) || 0,
      unit: String(it.unit || ""),
      price: Number(it.price) || 0,
      discount: Number(it.discount) || 0,
      tax_rate: Number(it.tax_rate) || 0,
      product_id: it.product_id ? Number(it.product_id) : null,
      account_code: it.account_code || undefined,
    }));
}

async function getDocRow(id: number) {
  return await get<{
    id: number; kind: string; doc_no: string; doc_date: string; due_date: string; status: string;
    items: string; total: number; tax_total: number; brand: string; paid: number; meta: string;
  }>("SELECT id, kind, doc_no, doc_date, due_date, status, items, total, tax_total, brand, paid, meta FROM documents WHERE id = ?", id);
}

async function setMetaFlag(id: number, key: string, value: unknown) {
  const doc = await get<{ meta: string }>("SELECT meta FROM documents WHERE id = ?", id);
  let meta: Record<string, unknown> = {};
  try { meta = JSON.parse(doc?.meta || "{}"); } catch { meta = {}; }
  meta[key] = value;
  await run("UPDATE documents SET meta = ? WHERE id = ?", JSON.stringify(meta), id);
}

// Terapkan efek samping dokumen: jurnal, stok, HPP
async function applyDocumentEffects(id: number, kind: string, status: string) {
  const doc = await getDocRow(id);
  if (!doc) return;
  const items = JSON.parse(doc.items || "[]") as InvoiceItem[];
  let meta: Record<string, unknown> = {};
  try { meta = JSON.parse(doc.meta || "{}"); } catch { meta = {}; }
  const stockApplied = Boolean(meta.stock_applied);

  if (kind === "invoice") {
    await deleteJournalsBySource("invoice", id);
    const active = ACTIVE_STATUSES.includes(status);
    if (active) {
      await journalForInvoice({ id, doc_no: doc.doc_no, doc_date: doc.doc_date, total: doc.total, tax_total: doc.tax_total, items, brand: doc.brand });
    }

    // Stok & HPP hanya saat invoice aktif (bukan draft/batal)
    if (active && !stockApplied) {
      for (const it of items) {
        if (!it.product_id) continue;
        const prod = await get<{ id: number; category: string; cost: number; name: string }>("SELECT id, category, cost, name FROM products WHERE id = ?", it.product_id);
        if (!prod || prod.category !== "produk") continue;
        await run("UPDATE products SET stock = stock - ? WHERE id = ?", it.qty, prod.id);
        if (prod.cost > 0) {
          await postJournal({
            je_date: doc.doc_date,
            memo: `HPP penjualan ${doc.doc_no} — ${prod.name}`,
            ref: doc.doc_no,
            source: "cogs",
            source_id: id * 100 + prod.id,
            lines: [
              { account_code: "51200", debit: prod.cost * it.qty, memo: "Harga pokok penjualan" },
              { account_code: "11300", credit: prod.cost * it.qty, memo: "Persediaan barang" },
            ],
          });
        }
      }
      await setMetaFlag(id, "stock_applied", true);
    } else if (!active && stockApplied) {
      await reverseStock(id, doc.items);
      await setMetaFlag(id, "stock_applied", false);
    }
  }

  if (kind === "bill") {
    await deleteJournalsBySource("bill", id);
    if (ACTIVE_STATUSES.includes(status)) {
      await journalForBill({ id, doc_no: doc.doc_no, doc_date: doc.doc_date, total: doc.total, tax_total: doc.tax_total, items });
    }
  }
}

async function reverseStock(docId: number, itemsJson: string) {
  const items = JSON.parse(itemsJson || "[]") as InvoiceItem[];
  for (const it of items) {
    if (!it.product_id) continue;
    const prod = await get<{ id: number; category: string }>("SELECT id, category FROM products WHERE id = ?", it.product_id);
    if (prod?.category === "produk") {
      await run("UPDATE products SET stock = stock + ? WHERE id = ?", it.qty, prod.id);
      await deleteJournalsBySource("cogs", docId * 100 + prod.id);
    }
  }
}

const VALID_KINDS = ["invoice", "quote", "receipt", "nota", "delivery", "po", "bill"];

async function saveDocument_impl(input: DocInput): Promise<{ id: number; doc_no: string }> {
  const session = await requireSession();
  if (!VALID_KINDS.includes(input.kind)) throw new Error("Jenis dokumen tidak dikenal.");
  if (!input.doc_date) throw new Error("Tanggal dokumen wajib diisi.");
  if (input.contact_id) {
    const c = await get<{ id: number }>("SELECT id FROM contacts WHERE id = ?", input.contact_id);
    if (!c) throw new Error("Kontak yang dipilih tidak ditemukan. Pilih ulang atau tambahkan kontak baru.");
  }
  const items = cleanItems(input.items);
  const totals = computeItemTotals(items);
  const now = new Date().toISOString();
  const due = input.due_date || input.doc_date;
  let id = input.id ?? 0;
  let docNo = "";
  let effectiveStatus = input.status || "draft";

  if (id) {
    const existing = await getDocRow(id);
    if (!existing) throw new Error("Dokumen tidak ditemukan.");
    docNo = existing.doc_no;
    // Status mengikuti data tersimpan (tombol status punya aksinya sendiri) agar tidak menimpa
    // status yang baru saja diubah dari panel status.
    effectiveStatus = existing.status;
    const oldMeta = (() => { try { return JSON.parse(existing.meta || "{}"); } catch { return {}; } })();
    // Kembalikan stok bila sebelumnya sudah diterapkan, agar bisa dihitung ulang
    if (existing.kind === "invoice" && oldMeta.stock_applied) {
      await reverseStock(id, existing.items);
    }
    const newMeta = { ...(input.meta || {}) };
    if (existing.kind === "invoice") newMeta.stock_applied = false;
    await run(
      `UPDATE documents SET brand=?, doc_date=?, due_date=?, contact_id=?, title=?, subject=?, ref_no=?, items=?, subtotal=?, discount_total=?, tax_total=?, total=?, notes=?, terms=?, meta=?, updated_at=? WHERE id=?`,
      input.brand, input.doc_date, due, input.contact_id, input.title, input.title, input.ref_no, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, input.notes, input.terms,
      JSON.stringify(newMeta), now, id
    );
  } else {
    docNo = await generateDocNo(input.kind, input.doc_date);
    const meta = { ...(input.meta || {}) };
    if (input.kind === "invoice") meta.stock_applied = false;
    const res = await run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, source_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
      input.kind, docNo, input.brand, input.doc_date, due, effectiveStatus, input.contact_id,
      input.title, input.title, input.ref_no, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total,
      input.notes, input.terms, JSON.stringify(meta), input.source_id ?? (input.meta?.source_id as number) ?? null, now, now
    );
    id = res.lastInsertRowid;
  }

  await applyDocumentEffects(id, input.kind, effectiveStatus);
  await log(session, input.id ? `ubah ${input.kind}` : `buat ${input.kind}`, docNo);
  revalidatePath("/dashboard");
  return { id, doc_no: docNo };
}

async function saveDocumentAndRedirect_impl(input: DocInput, redirectBase: string) {
  const out = await saveDocument_impl(input);
  redirect(`${redirectBase}/${out.id}`);
}

async function createEmptyDocument_impl(kind: string, base: string) {
  await requireSession();
  const today = new Date().toISOString().slice(0, 10);
  const docNo = await generateDocNo(kind, today);
  const status = kind === "invoice" || kind === "bill" ? "draft" : kind === "quote" || kind === "po" ? "draft" : "terkirim";
  const res = await run(
    `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, created_at, updated_at)
     VALUES (?, ?, 'bestari-kids', ?, ?, ?, NULL, '', '', '', '[]', 0, 0, 0, 0, 0, '', '', '{}', ?, ?)`,
    kind, docNo, today, today, status, new Date().toISOString(), new Date().toISOString()
  );
  redirect(`${base}/${res.lastInsertRowid}`);
}

async function setDocumentStatus_impl(id: number, status: string) {
  const session = await requireSession();
  const doc = await getDocRow(id);
  if (!doc) throw new Error("Dokumen tidak ditemukan.");
  const allowed: Record<string, string[]> = {
    invoice: ["draft", "terkirim", "sebagian", "lunas", "jatuh_tempo", "batal"],
    bill: ["draft", "terkirim", "sebagian", "lunas", "jatuh_tempo", "batal"],
    quote: ["draft", "terkirim", "disetujui", "ditolak", "batal"],
    po: ["draft", "dikirim", "diterima", "batal"],
    receipt: ["terkirim", "batal"],
    nota: ["terkirim", "lunas", "batal"],
    delivery: ["dikirim", "diterima", "batal"],
  };
  if (!(allowed[doc.kind] || []).includes(status)) throw new Error(`Status "${status}" tidak berlaku untuk dokumen jenis ini.`);
  await run("UPDATE documents SET status = ?, updated_at = ? WHERE id = ?", status, new Date().toISOString(), id);
  await applyDocumentEffects(id, doc.kind, status);
  await log(session, "ubah status", `${doc.doc_no} → ${status}`);
  revalidatePath("/dashboard");
}

async function deleteDocument_impl(id: number) {
  const session = await requireSession();
  const doc = await getDocRow(id);
  if (!doc) return;
  const meta = (() => { try { return JSON.parse(doc.meta || "{}"); } catch { return {}; } })();
  if (doc.kind === "invoice" && meta.stock_applied) await reverseStock(id, doc.items);
  await deleteJournalsBySource("invoice", id);
  await deleteJournalsBySource("bill", id);
  const payments = await all<{ id: number }>("SELECT id FROM payments WHERE document_id = ?", id);
  for (const p of payments) await deleteJournalsBySource("payment", p.id);
  await run("DELETE FROM payments WHERE document_id = ?", id);
  // hapus jurnal COGS yang tersisa
  const cogs = await all<{ source_id: number }>("SELECT source_id FROM journals WHERE source = 'cogs' AND source_id BETWEEN ? AND ?", id * 100, id * 100 + 99);
  for (const c of cogs) await deleteJournalsBySource("cogs", c.source_id);
  await run("DELETE FROM documents WHERE id = ?", id);
  await log(session, "hapus dokumen", `${doc.kind} ${doc.doc_no}`);
  revalidatePath("/dashboard");
}

// ── Pembayaran invoice / bill
async function addPayment_impl(input: {
  document_id: number;
  pay_date: string;
  amount: number;
  method: string;
  account_code: string;
  reference: string;
  notes: string;
}): Promise<{ paymentId: number }> {
  const session = await requireSession();
  const doc = await getDocRow(input.document_id);
  if (!doc) throw new Error("Dokumen tidak ditemukan.");
  if (doc.kind !== "invoice" && doc.kind !== "bill") throw new Error("Pembayaran hanya berlaku untuk invoice atau faktur pembelian.");
  if (doc.status === "batal") throw new Error("Dokumen sudah dibatalkan sehingga tidak dapat menerima pembayaran.");
  const amount = Number(input.amount) || 0;
  if (amount <= 0) throw new Error("Jumlah pembayaran harus lebih dari nol.");
  if (!input.pay_date) throw new Error("Tanggal pembayaran wajib diisi.");
  const outstanding = Number(doc.total) - Number(doc.paid);
  if (amount > outstanding + 0.5) throw new Error(`Jumlah pembayaran melebihi sisa tagihan (${outstanding.toLocaleString("id-ID")}).`);
  const payAcct = await get<{ id: number }>("SELECT id FROM accounts WHERE code = ?", input.account_code || "");
  if (!payAcct) throw new Error("Akun kas/bank pembayaran tidak ditemukan.");
  const paymentId = await tx(async () => {
    const r = await run(
      "INSERT INTO payments (document_id, brand, pay_date, amount, method, account_code, reference, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      doc.id, doc.brand, input.pay_date, amount, input.method, input.account_code, input.reference, input.notes, new Date().toISOString()
    );
    await run("UPDATE documents SET paid = paid + ? WHERE id = ?", amount, doc.id);
    const paidRow = await get<{ paid: number }>("SELECT paid FROM documents WHERE id = ?", doc.id);
    const paid = paidRow?.paid ?? 0;
    const status = paid + 0.5 >= doc.total ? "lunas" : "sebagian";
    await run("UPDATE documents SET status = ? WHERE id = ?", status, doc.id);
    await journalForPayment({ id: r.lastInsertRowid, document_id: doc.id, pay_date: input.pay_date, amount, account_code: input.account_code, method: input.method });
    return r.lastInsertRowid;
  });
  await log(session, "pembayaran", `${doc.doc_no} sebesar ${amount}`);
  revalidatePath("/dashboard");
  return { paymentId };
}

async function deletePayment_impl(paymentId: number) {
  await requireSession();
  const p = await get<{ document_id: number; amount: number }>("SELECT document_id, amount FROM payments WHERE id = ?", paymentId);
  if (!p) return;
  await deleteJournalsBySource("payment", paymentId);
  await run("DELETE FROM payments WHERE id = ?", paymentId);
  await run("UPDATE documents SET paid = MAX(0, paid - ?) WHERE id = ?", p.amount, p.document_id);
  await refreshDocPaid(p.document_id);
  revalidatePath("/dashboard");
}

// ── Konversi dokumen (quote → invoice, invoice → receipt/delivery/nota, po → bill)
async function convertDocument_impl(sourceId: number, targetKind: "invoice" | "receipt" | "delivery" | "nota" | "bill"): Promise<{ id: number }> {
  const session = await requireSession();
  const src = await get<{
    id: number; kind: string; doc_no: string; brand: string; doc_date: string; due_date: string; contact_id: number | null;
    title: string; items: string; subtotal: number; discount_total: number; tax_total: number; total: number; notes: string; terms: string; meta: string;
  }>("SELECT * FROM documents WHERE id = ?", sourceId);
  if (!src) throw new Error("Dokumen sumber tidak ditemukan.");
  const allowedConv: Record<string, string[]> = {
    quote: ["invoice"],
    invoice: ["receipt", "delivery", "nota"],
    po: ["bill"],
  };
  if (!(allowedConv[src.kind] || []).includes(targetKind)) {
    throw new Error("Konversi dokumen ini tidak diizinkan.");
  }
  const today = new Date().toISOString().slice(0, 10);
  const items = JSON.parse(src.items || "[]");
  let meta: Record<string, unknown> = {};
  let total = src.total;
  let taxTotal = src.tax_total;
  let subtotal = src.subtotal;
  let discountTotal = src.discount_total;
  let status = "draft";
  let dueDate = src.due_date || today;
  let refNo = src.doc_no;

  if (targetKind === "receipt") {
    meta = { for_invoice: src.doc_no, method: "Transfer Bank", account: "" };
    status = "terkirim";
    subtotal = src.total; discountTotal = 0; taxTotal = 0; total = src.total;
  } else if (targetKind === "delivery") {
    meta = { tgl_kirim: today, pengirim: "", kendaraan: "", alamat_kirim: "" };
    status = "dikirim";
  } else if (targetKind === "nota") {
    meta = { tunai: 0 };
    status = "terkirim";
    subtotal = src.total; discountTotal = 0; taxTotal = 0; total = src.total;
  } else if (targetKind === "invoice" || targetKind === "bill") {
    meta = { source_id: src.id, source_doc: src.doc_no };
    status = "draft";
    dueDate = src.due_date || today;
  }

  const docNo = await generateDocNo(targetKind, today);
  const res = await tx(async () => {
    const r = await run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, source_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
      targetKind, docNo, src.brand, today, dueDate, status, src.contact_id, src.title, src.title, refNo, JSON.stringify(items),
      subtotal, discountTotal, taxTotal, total, src.notes, src.terms, JSON.stringify(meta), src.id,
      new Date().toISOString(), new Date().toISOString()
    );
    if (src.kind === "quote" && targetKind === "invoice") await run("UPDATE documents SET status = 'disetujui' WHERE id = ?", src.id);
    if (src.kind === "po" && targetKind === "bill") {
      await run("UPDATE documents SET status = 'diterima' WHERE id = ?", src.id);
      await run("UPDATE documents SET status = 'terkirim' WHERE id = ?", r.lastInsertRowid);
    }
    return r.lastInsertRowid;
  });
  if (targetKind === "invoice") await applyDocumentEffects(res, "invoice", status);
  if (targetKind === "bill") await applyDocumentEffects(res, "bill", "terkirim");
  await log(session, "konversi dokumen", `${src.doc_no} → ${targetKind} ${docNo}`);
  revalidatePath("/dashboard");
  return { id: res };
}

async function duplicateDocument_impl(sourceId: number): Promise<{ id: number }> {
  const session = await requireSession();
  const src = await get<{ kind: string; brand: string; contact_id: number | null; title: string; items: string; notes: string; terms: string }>(
    "SELECT kind, brand, contact_id, title, items, notes, terms FROM documents WHERE id = ?",
    sourceId
  );
  if (!src) throw new Error("Dokumen tidak ditemukan.");
  const today = new Date().toISOString().slice(0, 10);
  const items = JSON.parse(src.items || "[]");
  const totals = computeItemTotals(items);
  const docNo = await generateDocNo(src.kind, today);
  const status = src.kind === "receipt" || src.kind === "nota" ? "terkirim" : src.kind === "delivery" ? "dikirim" : "draft";
  const r = await run(
    `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, 0, ?, ?, '{}', ?, ?)`,
    src.kind, docNo, src.brand, today, today, status, src.contact_id, src.title, src.title, JSON.stringify(items),
    totals.subtotal, totals.discount_total, totals.tax_total, totals.total, src.notes, src.terms,
    new Date().toISOString(), new Date().toISOString()
  );
  await log(session, "duplikat dokumen", `${src.kind} ${docNo}`);
  revalidatePath("/dashboard");
  return { id: r.lastInsertRowid };
}

// ── Ekspor aksi terbungkus: hasil selalu {{ ok, data|error }} agar pesan error tampil di UI
export async function saveDocument(...args: Parameters<typeof saveDocument_impl>) {
  return act(() => saveDocument_impl(...args));
}

export async function saveDocumentAndRedirect(...args: Parameters<typeof saveDocumentAndRedirect_impl>) {
  return act(() => saveDocumentAndRedirect_impl(...args));
}

export async function createEmptyDocument(...args: Parameters<typeof createEmptyDocument_impl>) {
  return act(() => createEmptyDocument_impl(...args));
}

export async function setDocumentStatus(...args: Parameters<typeof setDocumentStatus_impl>) {
  return act(() => setDocumentStatus_impl(...args));
}

export async function deleteDocument(...args: Parameters<typeof deleteDocument_impl>) {
  return act(() => deleteDocument_impl(...args));
}

export async function addPayment(...args: Parameters<typeof addPayment_impl>) {
  return act(() => addPayment_impl(...args));
}

export async function deletePayment(...args: Parameters<typeof deletePayment_impl>) {
  return act(() => deletePayment_impl(...args));
}

export async function convertDocument(...args: Parameters<typeof convertDocument_impl>) {
  return act(() => convertDocument_impl(...args));
}

export async function duplicateDocument(...args: Parameters<typeof duplicateDocument_impl>) {
  return act(() => duplicateDocument_impl(...args));
}
