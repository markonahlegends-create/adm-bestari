import { getCompany, getBrands, listContacts, listProducts, listAccounts, listDocuments, getDocument } from "@/lib/queries";
import { all } from "@/lib/db";
import type { InvoiceItem } from "@/lib/types";

export async function loadWorkspaceData() {
  const company = await getCompany();
  const brands = await getBrands();
  const contacts = await listContacts();
  const products = await listProducts();
  const accounts = await listAccounts();
  return { company, brands, contacts, products, accounts };
}

export async function loadDocPage(id: number) {
  const doc = await getDocument(id);
  if (!doc) return null;
  const payments = await all<{ id: number; pay_date: string; amount: number; method: string; account_code: string; reference: string; notes: string }>(
    "SELECT id, pay_date, amount, method, account_code, reference, notes FROM payments WHERE document_id = ? ORDER BY pay_date, id",
    id
  );
  return { doc, payments, ...(await loadWorkspaceData()) };
}

export function newDocRecord(kind: string) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: 0,
    kind,
    doc_no: "",
    brand: "bestari-kids",
    doc_date: today,
    due_date: today,
    status: kind === "invoice" || kind === "bill" || kind === "quote" || kind === "po" ? "draft" : "terkirim",
    contact_id: null,
    title: "",
    subject: "",
    ref_no: "",
    items: "[]",
    subtotal: 0,
    discount_total: 0,
    tax_total: 0,
    total: 0,
    paid: 0,
    notes: "",
    terms: "",
    meta: "{}",
    source_id: null,
    created_at: "",
    updated_at: "",
    contact_name: "",
    items_parsed: [] as InvoiceItem[],
    meta_parsed: {} as Record<string, unknown>,
  };
}

export { listDocuments };
