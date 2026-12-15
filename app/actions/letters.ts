"use server";

import { act } from "@/lib/actionResult";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run, get, all, tx } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { log, generateDocNo } from "@/lib/queries";
import { computeItemTotals } from "@/lib/accounting";
import { addDays } from "@/lib/dates";
import type { InvoiceItem } from "@/lib/types";

const BRANDS = ["bestari-kids", "swara-bestari"];
const LETTER_TYPE_KEYS = ["surat_resmi", "undangan", "penawaran", "pemberitahuan", "permohonan", "keterangan", "tugas", "balasan"];
function assertBrand(brand: string) {
  if (!BRANDS.includes(brand)) throw new Error("Kop / brand tidak dikenal.");
}

// ── Surat-menyurat
async function saveLetter_impl(input: {
  id?: number;
  brand: string;
  letter_date: string;
  type: string;
  recipient: string;
  recipient_address: string;
  subject: string;
  body: string;
  lampiran?: string;
  tembusan?: string;
  signer?: string;
  signer_title?: string;
}) {
  const session = await requireSession();
  assertBrand(input.brand);
  if (!input.letter_date) throw new Error("Tanggal surat wajib diisi.");
  if (!String(input.subject || "").trim()) throw new Error("Perihal surat wajib diisi.");
  if (!String(input.recipient || "").trim()) throw new Error("Penerima surat (Kepada) wajib diisi.");
  if (!String(input.body || "").trim()) throw new Error("Isi surat wajib diisi.");
  if (!LETTER_TYPE_KEYS.includes(input.type)) throw new Error("Jenis surat tidak dikenal.");
  const year = (input.letter_date || new Date().toISOString()).slice(0, 4);
  const now = new Date().toISOString();
  const meta = JSON.stringify({
    lampiran: input.lampiran || "",
    tembusan: input.tembusan || "",
    signer: input.signer || "",
    signer_title: input.signer_title || "",
  });
  let id = input.id ?? 0;
  if (id) {
    const existing = await get<{ id: number }>("SELECT id FROM letters WHERE id = ?", id);
    if (!existing) throw new Error("Surat tidak ditemukan.");
    await run(
      "UPDATE letters SET brand=?, letter_date=?, type=?, recipient=?, recipient_address=?, subject=?, body=?, meta=?, updated_at=? WHERE id=?",
      input.brand, input.letter_date, input.type, input.recipient, input.recipient_address, input.subject, input.body, meta, now, id
    );
  } else {
    const counterKey = `SRT-${year}`;
    const counterVal = ((await get<{ value: number }>("SELECT value FROM counters WHERE key = ?", counterKey)))?.value ?? 0;
    const existingLetters = await all<{ letter_no: string }>("SELECT letter_no FROM letters WHERE letter_no LIKE ?", `SRT/${year}/%`);
    let maxUsed = 0;
    for (const r of existingLetters) {
      const tail = Number(String(r.letter_no).slice(`SRT/${year}/`.length));
      if (Number.isFinite(tail) && tail > maxUsed) maxUsed = tail;
    }
    const seqVal = Math.max(counterVal, maxUsed) + 1;
    await run("INSERT INTO counters (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", counterKey, seqVal);
    const letterNo = `SRT/${year}/${String(seqVal).padStart(4, "0")}`;
    const r = await run(
      "INSERT INTO letters (letter_no, brand, letter_date, type, recipient, recipient_address, subject, body, meta, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      letterNo, input.brand, input.letter_date, input.type, input.recipient, input.recipient_address, input.subject, input.body, meta, now, now
    );
    id = r.lastInsertRowid;
  }
  await log(session, input.id ? "ubah surat" : "buat surat", input.subject || "");
  revalidatePath("/surat");
  return { id };
}

async function saveLetterAndRedirect_impl(input: Parameters<typeof saveLetter>[0]) {
  const out = await saveLetter_impl(input);
  redirect(`/surat/${out.id}`);
}

async function deleteLetter_impl(id: number) {
  const session = await requireSession();
  const row = await get<{ id: number }>("SELECT id FROM letters WHERE id = ?", id);
  if (!row) throw new Error("Surat tidak ditemukan.");
  await run("DELETE FROM letters WHERE id = ?", id);
  await log(session, "hapus surat", String(id));
  revalidatePath("/surat");
}

// ── Proposal penawaran
async function saveProposal_impl(input: {
  id?: number;
  brand: string;
  doc_date: string;
  contact_id: number | null;
  title: string;
  periode: string;
  validity_days: number;
  payment_terms: string;
  catatan: string;
  package_ids: number[];
  slot_ids: number[];
  items: InvoiceItem[];
  meta?: Record<string, unknown>;
}) {
  const session = await requireSession();
  assertBrand(input.brand);
  if (!input.doc_date) throw new Error("Tanggal proposal wajib diisi.");
  if (!String(input.title || "").trim()) throw new Error("Judul proposal wajib diisi.");
  if (input.contact_id) {
    const c = await get<{ id: number }>("SELECT id FROM contacts WHERE id = ?", input.contact_id);
    if (!c) throw new Error("Kontak yang dituju tidak ditemukan. Pilih ulang atau tambahkan kontak baru.");
  }
  const now = new Date().toISOString();
  const items = (input.items || []).filter((it) => (it.description || "").trim() !== "").map((it) => ({
    description: String(it.description || "").trim(),
    qty: Number(it.qty) || 0,
    unit: String(it.unit || "paket"),
    price: Number(it.price) || 0,
    discount: Number(it.discount) || 0,
    tax_rate: Number(it.tax_rate) || 0,
    product_id: it.product_id ? Number(it.product_id) : null,
    account_code: it.account_code || "41200",
  }));
  const totals = computeItemTotals(items);
  const metaObj = {
    type: "penawaran",
    periode: input.periode,
    validity_days: Number(input.validity_days) || 14,
    payment_terms: input.payment_terms,
    catatan: input.catatan,
    package_ids: input.package_ids || [],
    slot_ids: input.slot_ids || [],
    selected_items: items,
    ...(input.meta || {}),
  };
  let id = input.id ?? 0;
  let docNo = "";
  if (id) {
    const existing = await get<{ doc_no: string; meta: string; kind: string }>("SELECT doc_no, meta, kind FROM documents WHERE id = ?", id);
    if (!existing || existing.kind !== "quote") throw new Error("Proposal tidak ditemukan.");
    docNo = existing.doc_no;
    await run(`UPDATE documents SET brand=?, doc_date=?, due_date=?, contact_id=?, title=?, subject=?, items=?, subtotal=?, discount_total=?, tax_total=?, total=?, notes=?, meta=?, updated_at=? WHERE id=?`,
      input.brand, input.doc_date, addDays(input.doc_date, Number(input.validity_days) || 14), input.contact_id, input.title, input.title, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, input.catatan, JSON.stringify(metaObj), now, id);
  } else {
    docNo = await generateDocNo("quote", input.doc_date);
    const r = await run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, created_at, updated_at)
       VALUES ('quote', ?, ?, ?, ?, 'draft', ?, ?, ?, '', ?, ?, ?, ?, ?, 0, ?, '', ?, ?, ?)`,
      docNo, input.brand, input.doc_date, addDays(input.doc_date, Number(input.validity_days) || 14), input.contact_id, input.title, input.title, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, input.catatan, JSON.stringify(metaObj), now, now
    );
    id = r.lastInsertRowid;
  }
  await log(session, input.id ? "ubah proposal" : "buat proposal", docNo);
  revalidatePath("/proposal");
  return { id, doc_no: docNo };
}

async function saveProposalAndRedirect_impl(input: Parameters<typeof saveProposal>[0]) {
  const out = await saveProposal_impl(input);
  redirect(`/proposal/${out.id}`);
}

async function setProposalStatus_impl(id: number, status: string) {
  const session = await requireSession();
  if (!["draft", "terkirim", "disetujui", "ditolak", "batal"].includes(status)) throw new Error("Status proposal tidak dikenal.");
  const row = await get<{ doc_no: string }>("SELECT doc_no FROM documents WHERE id = ? AND kind = 'quote'", id);
  if (!row) throw new Error("Proposal tidak ditemukan.");
  await run("UPDATE documents SET status = ?, updated_at = ? WHERE id = ?", status, new Date().toISOString(), id);
  await log(session, "ubah status proposal", `${row.doc_no} → ${status}`);
  revalidatePath("/proposal");
}

async function deleteProposal_impl(id: number) {
  const session = await requireSession();
  const d = await get<{ doc_no: string }>("SELECT doc_no FROM documents WHERE id = ? AND kind = 'quote'", id);
  await run("DELETE FROM documents WHERE id = ? AND kind = 'quote'", id);
  await log(session, "hapus proposal", d?.doc_no ?? String(id));
  revalidatePath("/proposal");
}

// Konversi proposal → invoice
async function proposalToInvoice_impl(id: number): Promise<{ invoiceId: number }> {
  const session = await requireSession();
  const src = await get<{ id: number; doc_no: string; brand: string; contact_id: number | null; title: string; items: string; total: number; meta: string; doc_date: string }>(
    "SELECT * FROM documents WHERE id = ? AND kind = 'quote'",
    id
  );
  if (!src) throw new Error("Proposal tidak ditemukan.");
  const today = new Date().toISOString().slice(0, 10);
  const items = JSON.parse(src.items || "[]");
  if (!Array.isArray(items) || items.length === 0) throw new Error("Proposal belum memiliki rincian item. Tambahkan item penawaran terlebih dahulu.");
  const totals = computeItemTotals(items);
  const docNo = await generateDocNo("invoice", today);
  const res = await tx(async () => {
    const r = await run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, source_id, created_at, updated_at)
       VALUES ('invoice', ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', 'Pembayaran paling lambat 14 hari setelah invoice diterima.', ?, ?, ?, ?)`,
      docNo, src.brand, today, addDays(today, 14), src.contact_id, src.title, src.title, src.doc_no, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, JSON.stringify({ source_doc: src.doc_no, stock_applied: false }), src.id,
      new Date().toISOString(), new Date().toISOString()
    );
    await run("UPDATE documents SET status = 'disetujui' WHERE id = ?", src.id);
    return r.lastInsertRowid;
  });
  await log(session, "proposal → invoice", docNo);
  revalidatePath("/proposal");
  return { invoiceId: res };
}

async function proposalToInvoiceAndRedirect_impl(id: number) {
  const out = await proposalToInvoice_impl(id);
  redirect(`/invoice/${out.invoiceId}`);
}

// Daftar surat (helper untuk pencarian global)
export async function searchAll(q: string) {
  await requireSession();
  const like = `%${q.toLowerCase()}%`;
  const invoices = await all<{ id: number; doc_no: string; kind: string; title: string; total: number }>("SELECT id, doc_no, kind, title, total FROM documents WHERE (lower(doc_no) LIKE ? OR lower(title) LIKE ?) LIMIT 8", like, like);
  const contacts = await all<{ id: number; name: string; email: string }>("SELECT id, name, email FROM contacts WHERE lower(name) LIKE ? OR lower(email) LIKE ? LIMIT 6", like, like);
  const letters = await all<{ id: number; letter_no: string; subject: string }>("SELECT id, letter_no, subject FROM letters WHERE lower(letter_no) LIKE ? OR lower(subject) LIKE ? OR lower(recipient) LIKE ? LIMIT 6", like, like, like);
  const products = await all<{ id: number; name: string; sku: string }>("SELECT id, name, sku FROM products WHERE lower(name) LIKE ? OR lower(sku) LIKE ? LIMIT 6", like, like);
  return { invoices, contacts, letters, products };
}

// ── Ekspor aksi terbungkus: hasil selalu {{ ok, data|error }} agar pesan error tampil di UI
export async function saveLetter(...args: Parameters<typeof saveLetter_impl>) {
  return act(() => saveLetter_impl(...args));
}

export async function saveLetterAndRedirect(...args: Parameters<typeof saveLetterAndRedirect_impl>) {
  return act(() => saveLetterAndRedirect_impl(...args));
}

export async function deleteLetter(...args: Parameters<typeof deleteLetter_impl>) {
  return act(() => deleteLetter_impl(...args));
}

export async function saveProposal(...args: Parameters<typeof saveProposal_impl>) {
  return act(() => saveProposal_impl(...args));
}

export async function saveProposalAndRedirect(...args: Parameters<typeof saveProposalAndRedirect_impl>) {
  return act(() => saveProposalAndRedirect_impl(...args));
}

export async function setProposalStatus(...args: Parameters<typeof setProposalStatus_impl>) {
  return act(() => setProposalStatus_impl(...args));
}

export async function deleteProposal(...args: Parameters<typeof deleteProposal_impl>) {
  return act(() => deleteProposal_impl(...args));
}

export async function proposalToInvoice(...args: Parameters<typeof proposalToInvoice_impl>) {
  return act(() => proposalToInvoice_impl(...args));
}

export async function proposalToInvoiceAndRedirect(...args: Parameters<typeof proposalToInvoiceAndRedirect_impl>) {
  return act(() => proposalToInvoiceAndRedirect_impl(...args));
}
