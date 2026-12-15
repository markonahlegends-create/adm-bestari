"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run, get, all, tx } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { log, generateDocNo } from "@/lib/queries";
import { computeItemTotals } from "@/lib/accounting";
import { addDays } from "@/lib/dates";
import type { InvoiceItem } from "@/lib/types";

// ── Surat-menyurat
export async function saveLetter(input: {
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
    run(
      "UPDATE letters SET brand=?, letter_date=?, type=?, recipient=?, recipient_address=?, subject=?, body=?, meta=?, updated_at=? WHERE id=?",
      input.brand, input.letter_date, input.type, input.recipient, input.recipient_address, input.subject, input.body, meta, now, id
    );
  } else {
    const counterKey = `SRT-${year}`;
    const counterVal = get<{ value: number }>("SELECT value FROM counters WHERE key = ?", counterKey)?.value ?? 0;
    const existingLetters = all<{ letter_no: string }>("SELECT letter_no FROM letters WHERE letter_no LIKE ?", `SRT/${year}/%`);
    let maxUsed = 0;
    for (const r of existingLetters) {
      const tail = Number(String(r.letter_no).slice(`SRT/${year}/`.length));
      if (Number.isFinite(tail) && tail > maxUsed) maxUsed = tail;
    }
    const seqVal = Math.max(counterVal, maxUsed) + 1;
    run("INSERT INTO counters (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", counterKey, seqVal);
    const letterNo = `SRT/${year}/${String(seqVal).padStart(4, "0")}`;
    const r = run(
      "INSERT INTO letters (letter_no, brand, letter_date, type, recipient, recipient_address, subject, body, meta, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      letterNo, input.brand, input.letter_date, input.type, input.recipient, input.recipient_address, input.subject, input.body, meta, now, now
    );
    id = r.lastInsertRowid;
  }
  log(session, input.id ? "ubah surat" : "buat surat", input.subject || "");
  revalidatePath("/surat");
  return { id };
}

export async function saveLetterAndRedirect(input: Parameters<typeof saveLetter>[0]) {
  const out = await saveLetter(input);
  redirect(`/surat/${out.id}`);
}

export async function deleteLetter(id: number) {
  const session = await requireSession();
  run("DELETE FROM letters WHERE id = ?", id);
  log(session, "hapus surat", String(id));
  revalidatePath("/surat");
}

// ── Proposal penawaran
export async function saveProposal(input: {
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
  const now = new Date().toISOString();
  const items = (input.items || []).filter((it) => (it.description || "").trim() !== "");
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
    const existing = get<{ doc_no: string; meta: string }>("SELECT doc_no, meta FROM documents WHERE id = ?", id);
    if (!existing) throw new Error("Proposal tidak ditemukan.");
    docNo = existing.doc_no;
    run(`UPDATE documents SET brand=?, doc_date=?, due_date=?, contact_id=?, title=?, subject=?, items=?, subtotal=?, discount_total=?, tax_total=?, total=?, notes=?, meta=?, updated_at=? WHERE id=?`,
      input.brand, input.doc_date, addDays(input.doc_date, Number(input.validity_days) || 14), input.contact_id, input.title, input.title, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, input.catatan, JSON.stringify(metaObj), now, id);
  } else {
    docNo = generateDocNo("quote", input.doc_date);
    const r = run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, created_at, updated_at)
       VALUES ('quote', ?, ?, ?, ?, 'draft', ?, ?, ?, '', ?, ?, ?, ?, ?, 0, ?, '', ?, ?, ?)`,
      docNo, input.brand, input.doc_date, addDays(input.doc_date, Number(input.validity_days) || 14), input.contact_id, input.title, input.title, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, input.catatan, JSON.stringify(metaObj), now, now
    );
    id = r.lastInsertRowid;
  }
  log(session, input.id ? "ubah proposal" : "buat proposal", docNo);
  revalidatePath("/proposal");
  return { id, doc_no: docNo };
}

export async function saveProposalAndRedirect(input: Parameters<typeof saveProposal>[0]) {
  const out = await saveProposal(input);
  redirect(`/proposal/${out.id}`);
}

export async function setProposalStatus(id: number, status: string) {
  await requireSession();
  run("UPDATE documents SET status = ?, updated_at = ? WHERE id = ?", status, new Date().toISOString(), id);
  revalidatePath("/proposal");
}

export async function deleteProposal(id: number) {
  const session = await requireSession();
  const d = get<{ doc_no: string }>("SELECT doc_no FROM documents WHERE id = ? AND kind = 'quote'", id);
  run("DELETE FROM documents WHERE id = ? AND kind = 'quote'", id);
  log(session, "hapus proposal", d?.doc_no ?? String(id));
  revalidatePath("/proposal");
}

// Konversi proposal → invoice
export async function proposalToInvoice(id: number): Promise<{ invoiceId: number }> {
  const session = await requireSession();
  const src = get<{ id: number; doc_no: string; brand: string; contact_id: number | null; title: string; items: string; total: number; meta: string; doc_date: string }>(
    "SELECT * FROM documents WHERE id = ? AND kind = 'quote'",
    id
  );
  if (!src) throw new Error("Proposal tidak ditemukan.");
  const today = new Date().toISOString().slice(0, 10);
  const items = JSON.parse(src.items || "[]");
  const totals = computeItemTotals(items);
  const docNo = generateDocNo("invoice", today);
  const res = tx(() => {
    const r = run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, source_id, created_at, updated_at)
       VALUES ('invoice', ?, ?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '', 'Pembayaran paling lambat 14 hari setelah invoice diterima.', ?, ?, ?, ?)`,
      docNo, src.brand, today, addDays(today, 14), src.contact_id, src.title, src.title, src.doc_no, JSON.stringify(items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, JSON.stringify({ source_doc: src.doc_no, stock_applied: false }), src.id,
      new Date().toISOString(), new Date().toISOString()
    );
    run("UPDATE documents SET status = 'disetujui' WHERE id = ?", src.id);
    return r.lastInsertRowid;
  });
  log(session, "proposal → invoice", docNo);
  revalidatePath("/proposal");
  return { invoiceId: res };
}

export async function proposalToInvoiceAndRedirect(id: number) {
  const out = await proposalToInvoice(id);
  redirect(`/invoice/${out.invoiceId}`);
}

// Daftar surat (helper untuk pencarian global)
export async function searchAll(q: string) {
  await requireSession();
  const like = `%${q.toLowerCase()}%`;
  const invoices = all<{ id: number; doc_no: string; kind: string; title: string; total: number }>("SELECT id, doc_no, kind, title, total FROM documents WHERE (lower(doc_no) LIKE ? OR lower(title) LIKE ?) LIMIT 8", like, like);
  const contacts = all<{ id: number; name: string; email: string }>("SELECT id, name, email FROM contacts WHERE lower(name) LIKE ? OR lower(email) LIKE ? LIMIT 6", like, like);
  const letters = all<{ id: number; letter_no: string; subject: string }>("SELECT id, letter_no, subject FROM letters WHERE lower(letter_no) LIKE ? OR lower(subject) LIKE ? OR lower(recipient) LIKE ? LIMIT 6", like, like, like);
  const products = all<{ id: number; name: string; sku: string }>("SELECT id, name, sku FROM products WHERE lower(name) LIKE ? OR lower(sku) LIKE ? LIMIT 6", like, like);
  return { invoices, contacts, letters, products };
}
