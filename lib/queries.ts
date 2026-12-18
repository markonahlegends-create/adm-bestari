// Query bersama: profil, brand, kontak, produk, akun, pajak, dokumen
import { all, get, run, settingSet, logActivity } from "./db";
import type { Brand, BrandKey, Company, Contact, Product, Account, Tax, DocumentRow, InvoiceItem } from "./types";
import { DEFAULT_BRANDS } from "./brands";

export async function getCompany(): Promise<Company> {
  const row = await get<Company>("SELECT * FROM company WHERE id = 1");
  if (row) return row;
  return {
    id: 1,
    name: "Bestari Media Group",
    legal_name: "Bestari Media Group",
    npwp: "",
    address: "",
    city: "Cilegon",
    province: "Banten",
    postal_code: "",
    phone: "",
    email: "",
    website: "",
    founded: "",
    director_name: "",
    director_title: "",
    bank_name: "",
    bank_account: "",
    bank_holder: "",
    npwp_address: "",
    default_tax_rate: 11,
    invoice_prefix: "INV",
    receipt_prefix: "KWT",
    letter_prefix: "SRT",
    quote_prefix: "PNW",
    delivery_prefix: "SJ",
    notes: "",
  };
}

export async function getBrands(): Promise<Record<BrandKey, Brand>> {
  const out: Partial<Record<BrandKey, Brand>> = {};
  for (const key of ["bestari-kids", "swara-bestari"] as BrandKey[]) {
    const row = await get<{ data: string }>("SELECT data FROM brands WHERE key = ?", key);
    let data: Partial<Brand> = {};
    try {
      data = row ? JSON.parse(row.data) : {};
    } catch {
      data = {};
    }
    out[key] = { ...DEFAULT_BRANDS[key], ...data, key };
  }
  return out as Record<BrandKey, Brand>;
}

export async function getBrand(key: string): Promise<Brand> {
  const brands = await getBrands();
  return brands[(key as BrandKey) in brands ? (key as BrandKey) : "bestari-kids"];
}

export async function saveBrand(key: BrandKey, patch: Partial<Brand>): Promise<void> {
  const current = await getBrand(key);
  const merged = { ...current, ...patch, key };
  await run("INSERT INTO brands (key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data", key, JSON.stringify(merged));
}

export async function listContacts(search = ""): Promise<Contact[]> {
  if (search) {
    const q = `%${search.toLowerCase()}%`;
    return all<Contact>(
      "SELECT * FROM contacts WHERE lower(name) LIKE ? OR lower(company_name) LIKE ? OR lower(email) LIKE ? ORDER BY name",
      q, q, q
    );
  }
  return all<Contact>("SELECT * FROM contacts ORDER BY name");
}

export async function getContact(id: number | null | undefined): Promise<Contact | undefined> {
  if (!id) return undefined;
  return get<Contact>("SELECT * FROM contacts WHERE id = ?", id);
}

export async function listProducts(): Promise<Product[]> {
  return all<Product>("SELECT * FROM products ORDER BY category, name");
}

export async function listAccounts(onlyActive = true): Promise<Account[]> {
  return all<Account>(`SELECT * FROM accounts ${onlyActive ? "WHERE active = 1" : ""} ORDER BY code`);
}

export async function listTaxes(): Promise<Tax[]> {
  return all<Tax>("SELECT * FROM taxes WHERE active = 1 ORDER BY id");
}

export async function listDocuments(kind: string, opts: { brand?: string; status?: string; search?: string; limit?: number } = {}): Promise<DocumentRow[]> {
  const where = ["d.kind = ?"];
  const params: unknown[] = [kind];
  if (opts.brand && opts.brand !== "all") {
    where.push("d.brand = ?");
    params.push(opts.brand);
  }
  if (opts.status && opts.status !== "all") {
    where.push("d.status = ?");
    params.push(opts.status);
  }
  if (opts.search) {
    where.push("(lower(d.doc_no) LIKE ? OR lower(d.title) LIKE ? OR lower(COALESCE(c.name,'')) LIKE ?)");
    const q = `%${opts.search.toLowerCase()}%`;
    params.push(q, q, q);
  }
  const limit = opts.limit ? `LIMIT ${Number(opts.limit)}` : "";
  return all<DocumentRow>(
    `SELECT d.*, c.name AS contact_name FROM documents d LEFT JOIN contacts c ON c.id = d.contact_id
      WHERE ${where.join(" AND ")} ORDER BY d.doc_date DESC, d.id DESC ${limit}`,
    ...params
  );
}

export async function getDocument(id: number): Promise<(DocumentRow & { items_parsed: InvoiceItem[]; meta_parsed: Record<string, unknown> }) | undefined> {
  const row = await get<DocumentRow>("SELECT d.*, c.name AS contact_name FROM documents d LEFT JOIN contacts c ON c.id = d.contact_id WHERE d.id = ?", id);
  if (!row) return undefined;
  return parseDoc(row);
}

export function parseDoc(row: DocumentRow) {
  let items: InvoiceItem[] = [];
  let meta: Record<string, unknown> = {};
  try { items = JSON.parse(row.items || "[]"); } catch { items = []; }
  try { meta = JSON.parse(row.meta || "{}"); } catch { meta = {}; }
  return { ...row, items_parsed: items, meta_parsed: meta };
}

export async function docPrefix(kind: string): Promise<string> {
  const c = await getCompany();
  switch (kind) {
    case "invoice": return c.invoice_prefix || "INV";
    case "receipt": return c.receipt_prefix || "KWT";
    case "quote": return c.quote_prefix || "PNW";
    case "delivery": return c.delivery_prefix || "SJ";
    case "nota": return "NTA";
    case "po": return "PO";
    case "bill": return "BILL";
    default: return "DOC";
  }
}

export async function generateDocNo(kind: string, date: string): Promise<string> {
  const prefix = await docPrefix(kind);
  const year = (date || new Date().toISOString()).slice(0, 4);
  const key = `${prefix}-${year}`;
  // Ambil nomor terbesar yang sudah terpakai (baik dari counter maupun data lama) agar tidak pernah bentrok
  const counter = (await get<{ value: number }>("SELECT value FROM counters WHERE key = ?", key))?.value ?? 0;
  const existing = await all<{ doc_no: string }>(
    "SELECT doc_no FROM documents WHERE doc_no LIKE ? AND doc_no NOT LIKE ?",
    `${key}-%`,
    `${key}-%-%`
  );
  let maxUsed = 0;
  for (const r of existing) {
    const tail = Number(String(r.doc_no).slice(key.length + 1));
    if (Number.isFinite(tail) && tail > maxUsed) maxUsed = tail;
  }
  const next = Math.max(counter, maxUsed) + 1;
  await run("INSERT INTO counters (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, next);
  return `${key}-${String(next).padStart(4, "0")}`;
}

export async function log(user: { username: string }, action: string, detail = ""): Promise<void> {
  await logActivity(user.username, action, detail);
}

export async function setSetting(key: string, value: string): Promise<void> {
  await settingSet(key, value);
}
