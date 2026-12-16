// Tipe bersama untuk seluruh aplikasi Adm Bestari

export type BrandKey = "bestari-kids" | "swara-bestari";

export interface Brand {
  key: BrandKey;
  name: string;
  tagline: string;
  about: string;
  website: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  established: string;
  legalName: string;
  signerName: string;
  signerTitle: string;
  npwp: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  accent: string;
  accentSoft: string;
  ink: string;
  paper: string;
  motif: string;
}

export interface Company {
  id: number;
  name: string;
  legal_name: string;
  npwp: string;
  address: string;
  city: string;
  province: string;
  postal_code: string;
  phone: string;
  email: string;
  website: string;
  founded: string;
  director_name: string;
  director_title: string;
  bank_name: string;
  bank_account: string;
  bank_holder: string;
  npwp_address: string;
  default_tax_rate: number;
  invoice_prefix: string;
  receipt_prefix: string;
  letter_prefix: string;
  quote_prefix: string;
  delivery_prefix: string;
  notes: string;
  updated_at?: string;
}

export interface Contact {
  id: number;
  code: string;
  name: string;
  type: "customer" | "vendor" | "both";
  company_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  npwp: string;
  notes: string;
  created_at?: string;
  receivable?: number;
  payable?: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  category: "produk" | "jasa";
  unit: string;
  price: number;
  cost: number;
  stock: number;
  min_stock: number;
  taxable: number;
  description: string;
  active: number;
}

export interface Account {
  id: number;
  code: string;
  name: string;
  type: "aset" | "kewajiban" | "ekuitas" | "pendapatan" | "beban";
  normal: "debit" | "kredit";
  group_name: string;
  is_cash: number;
  opening_balance: number;
  system: number;
  active: number;
}

export interface Tax {
  id: number;
  name: string;
  rate: number;
  type: "ppn" | "pph" | "none";
  active: number;
}

export interface JournalLineDraft {
  account_code: string;
  account_name?: string;
  debit: number;
  credit: number;
  memo?: string;
}

export interface InvoiceItem {
  description: string;
  qty: number;
  unit: string;
  price: number;
  discount: number;
  tax_rate: number;
  product_id?: number | null;
  account_code?: string;
}

export interface DocumentRow {
  id: number;
  kind: "invoice" | "quote" | "receipt" | "nota" | "delivery" | "po" | "bill" | "letter";
  doc_no: string;
  brand: BrandKey | "all" | "";
  doc_date: string;
  due_date: string;
  status: string;
  contact_id: number | null;
  contact_name?: string;
  title: string;
  subject: string;
  ref_no: string;
  items: string; // JSON InvoiceItem[]
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  paid: number;
  notes: string;
  terms: string;
  meta: string; // JSON bebas per jenis dokumen
  source_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionRow {
  id: number;
  kind: "income" | "expense";
  trx_no: string;
  trx_date: string;
  brand: BrandKey | "";
  contact_id: number | null;
  contact_name?: string;
  category: string;
  account_code: string;
  amount: number;
  payment_method: string;
  reference: string;
  description: string;
  doc_id: number | null;
  created_at: string;
}

export interface JournalRow {
  id: number;
  je_no: string;
  je_date: string;
  memo: string;
  ref: string;
  source: string;
  source_id: number | null;
  status: "posted" | "draft";
  total: number;
  lines?: JournalLine[];
  created_at: string;
}

export interface JournalLine {
  id: number;
  journal_id: number;
  account_code: string;
  account_name?: string;
  debit: number;
  credit: number;
  memo: string;
}

export interface LedgerRow {
  id: number;
  ledger_no: string;
  brand: BrandKey;
  name: string;
  publisher: string;
  frequency: string;
  circulation: number;
  readers: number;
  audience_note: string;
  active: number;
  created_at?: string;
}

export interface AdSlotRow {
  id: number;
  brand: BrandKey;
  code: string;
  name: string;
  placement: string;
  size: string;
  width: number;
  height: number;
  rate: number;
  unit: string;
  active: number;
  sort: number;
  note: string;
}

export interface PackageRow {
  id: number;
  brand: BrandKey;
  name: string;
  tier: string;
  price: number;
  period: string;
  description: string;
  items: string;
  featured: number;
  active: number;
  sort: number;
  /** JSON MomentDetail (format baku paket momen A–D), kosong bila paket biasa */
  moment_detail?: string;
}

export interface PosterAdRow {
  id: number;
  brand: BrandKey;
  name: string;
  image: string;
  href: string;
  active: number;
  sort: number;
  created_at?: string;
}

export interface AdDealRow {
  id: number;
  deal_no: string;
  brand: BrandKey;
  contact_id: number | null;
  contact_name?: string;
  package_id: number | null;
  slot_ids: string;
  title: string;
  start_date: string;
  end_date: string;
  value: number;
  status: "draft" | "terkirim" | "berjalan" | "selesai" | "batal";
  notes: string;
  doc_id: number | null;
  created_at: string;
}

export interface UserRow {
  id: number;
  username: string;
  name: string;
  email: string;
  role: "super_admin" | "admin" | "staff";
  active: number;
  created_at: string;
  last_login?: string;
}

export interface SettingRow {
  key: string;
  value: string;
}
