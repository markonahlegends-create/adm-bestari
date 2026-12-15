import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { runSeed, ensureMomentCatalog } from "./seed";

// ─────────────────────────────────────────────────────────────
//  Adm Bestari — Lapisan Basis Data (SQLite bawaan Node.js)
//  Tidak memerlukan modul native; basis data tersimpan di data/adm-bestari.db
// ─────────────────────────────────────────────────────────────

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = process.env.ADM_BESTARI_DB || path.join(DATA_DIR, "adm-bestari.db");

declare global {
  // eslint-disable-next-line no-var
  var __admBestariDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (globalThis.__admBestariDb) return globalThis.__admBestariDb;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  migrate(db);
  globalThis.__admBestariDb = db;
  seedIfEmpty(db);
  ensureMomentCatalog();
  return db;
}

export function all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): T[] {
  const stmt = getDb().prepare(sql);
  const rows = stmt.all(...(params as (string | number | null | bigint | Uint8Array)[])) as unknown[];
  return rows.map((r) => ({ ...(r as Record<string, unknown>) })) as T[];
}

export function get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): T | undefined {
  const stmt = getDb().prepare(sql);
  const row = stmt.get(...(params as (string | number | null | bigint | Uint8Array)[])) as unknown;
  return row ? ({ ...(row as Record<string, unknown>) } as T) : undefined;
}

export function run(sql: string, ...params: unknown[]) {
  const stmt = getDb().prepare(sql);
  const res = stmt.run(...(params as (string | number | null | bigint | Uint8Array)[]));
  return { changes: Number(res.changes), lastInsertRowid: Number(res.lastInsertRowid) };
}

export function tx<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [algo, salt, hash] = stored.split("$");
    if (algo !== "scrypt" || !salt || !hash) return false;
    const candidate = crypto.scryptSync(password, salt, 32).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(hash, "hex"));
  } catch {
    return false;
  }
}

export function settingGet(key: string, fallback = ""): string {
  const row = get<{ value: string }>("SELECT value FROM settings WHERE key = ?", key);
  return row?.value ?? fallback;
}

export function settingSet(key: string, value: string) {
  run(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value
  );
}

export function nextNumber(prefix: string, pad = 4): string {
  const db = getDb();
  const row = db.prepare("SELECT value FROM counters WHERE key = ?").get(prefix) as { value: number } | undefined;
  const next = (row ? Number(row.value) : 0) + 1;
  db.prepare(
    "INSERT INTO counters (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).run(prefix, next);
  return String(next).padStart(pad, "0");
}

export function logActivity(user: string, action: string, detail = "") {
  try {
    run("INSERT INTO activity_log (user, action, detail, created_at) VALUES (?, ?, ?, ?)", user, action, detail, new Date().toISOString());
  } catch {
    /* pencatatan log tidak boleh menggagalkan operasi utama */
  }
}

function ensureColumn(db: DatabaseSync, table: string, column: string, ddl: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (cols.some((c) => c.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}

function migrate(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS counters (key TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0);

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'staff',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT '',
      last_login TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS company (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL DEFAULT '',
      legal_name TEXT NOT NULL DEFAULT '',
      npwp TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      province TEXT NOT NULL DEFAULT '',
      postal_code TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      website TEXT NOT NULL DEFAULT '',
      founded TEXT NOT NULL DEFAULT '',
      director_name TEXT NOT NULL DEFAULT '',
      director_title TEXT NOT NULL DEFAULT '',
      bank_name TEXT NOT NULL DEFAULT '',
      bank_account TEXT NOT NULL DEFAULT '',
      bank_holder TEXT NOT NULL DEFAULT '',
      npwp_address TEXT NOT NULL DEFAULT '',
      default_tax_rate REAL NOT NULL DEFAULT 11,
      invoice_prefix TEXT NOT NULL DEFAULT 'INV',
      receipt_prefix TEXT NOT NULL DEFAULT 'KWT',
      letter_prefix TEXT NOT NULL DEFAULT 'SRT',
      quote_prefix TEXT NOT NULL DEFAULT 'PNW',
      delivery_prefix TEXT NOT NULL DEFAULT 'SJ',
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS brands (
      key TEXT PRIMARY KEY,
      data TEXT NOT NULL DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'customer',
      company_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      npwp TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'jasa',
      unit TEXT NOT NULL DEFAULT 'paket',
      price REAL NOT NULL DEFAULT 0,
      cost REAL NOT NULL DEFAULT 0,
      stock REAL NOT NULL DEFAULT 0,
      min_stock REAL NOT NULL DEFAULT 0,
      taxable INTEGER NOT NULL DEFAULT 1,
      description TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      normal TEXT NOT NULL,
      group_name TEXT NOT NULL DEFAULT '',
      is_cash INTEGER NOT NULL DEFAULT 0,
      opening_balance REAL NOT NULL DEFAULT 0,
      system INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS taxes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      rate REAL NOT NULL DEFAULT 0,
      type TEXT NOT NULL DEFAULT 'ppn',
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      doc_no TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT '',
      doc_date TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      contact_id INTEGER,
      title TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      ref_no TEXT NOT NULL DEFAULT '',
      items TEXT NOT NULL DEFAULT '[]',
      subtotal REAL NOT NULL DEFAULT 0,
      discount_total REAL NOT NULL DEFAULT 0,
      tax_total REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      paid REAL NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      terms TEXT NOT NULL DEFAULT '',
      meta TEXT NOT NULL DEFAULT '{}',
      source_id INTEGER,
      created_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_documents_kind ON documents(kind);
    CREATE INDEX IF NOT EXISTS idx_documents_contact ON documents(contact_id);

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL,
      brand TEXT NOT NULL DEFAULT '',
      pay_date TEXT NOT NULL DEFAULT '',
      amount REAL NOT NULL DEFAULT 0,
      method TEXT NOT NULL DEFAULT 'Transfer Bank',
      account_code TEXT NOT NULL DEFAULT '11020',
      reference TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      trx_no TEXT NOT NULL DEFAULT '',
      trx_date TEXT NOT NULL DEFAULT '',
      brand TEXT NOT NULL DEFAULT '',
      contact_id INTEGER,
      category TEXT NOT NULL DEFAULT '',
      account_code TEXT NOT NULL DEFAULT '11010',
      amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT '',
      reference TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      doc_id INTEGER,
      created_at TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(trx_date);

    CREATE TABLE IF NOT EXISTS journals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      je_no TEXT NOT NULL,
      je_date TEXT NOT NULL DEFAULT '',
      memo TEXT NOT NULL DEFAULT '',
      ref TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'manual',
      source_id INTEGER,
      status TEXT NOT NULL DEFAULT 'posted',
      created_at TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS journal_lines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      journal_id INTEGER NOT NULL,
      account_code TEXT NOT NULL,
      debit REAL NOT NULL DEFAULT 0,
      credit REAL NOT NULL DEFAULT 0,
      memo TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_journal_lines_journal ON journal_lines(journal_id);
    CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON journal_lines(account_code);

    CREATE TABLE IF NOT EXISTS letters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      letter_no TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT 'bestari-kids',
      letter_date TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL DEFAULT 'surat_resmi',
      recipient TEXT NOT NULL DEFAULT '',
      recipient_address TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      meta TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Peralatan Kantor',
      purchase_date TEXT NOT NULL DEFAULT '',
      cost REAL NOT NULL DEFAULT 0,
      salvage REAL NOT NULL DEFAULT 0,
      life_months INTEGER NOT NULL DEFAULT 48,
      account_code TEXT NOT NULL DEFAULT '12100',
      notes TEXT NOT NULL DEFAULT '',
      dep_months INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS ledgers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand TEXT NOT NULL,
      name TEXT NOT NULL,
      publisher TEXT NOT NULL DEFAULT '',
      frequency TEXT NOT NULL DEFAULT 'Bulanan',
      circulation INTEGER NOT NULL DEFAULT 0,
      readers INTEGER NOT NULL DEFAULT 0,
      audience_note TEXT NOT NULL DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS ad_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand TEXT NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      placement TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL DEFAULT '',
      width INTEGER NOT NULL DEFAULT 0,
      height INTEGER NOT NULL DEFAULT 0,
      rate REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '/ bulan',
      active INTEGER NOT NULL DEFAULT 1,
      sort INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand TEXT NOT NULL,
      name TEXT NOT NULL,
      tier TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL DEFAULT 0,
      period TEXT NOT NULL DEFAULT '/ bulan',
      description TEXT NOT NULL DEFAULT '',
      items TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      sort INTEGER NOT NULL DEFAULT 0,
      moment_detail TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS ad_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deal_no TEXT NOT NULL,
      brand TEXT NOT NULL,
      contact_id INTEGER,
      package_id INTEGER,
      slot_ids TEXT NOT NULL DEFAULT '[]',
      title TEXT NOT NULL DEFAULT '',
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      value REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft',
      notes TEXT NOT NULL DEFAULT '',
      doc_id INTEGER,
      created_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user TEXT NOT NULL DEFAULT '',
      action TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT ''
    );
  `);
  ensureColumn(db, "packages", "moment_detail", "TEXT NOT NULL DEFAULT ''");
}

// ── Seed dipisah ke modul tersendiri agar mudah dibaca ──
function seedIfEmpty(db: DatabaseSync) {
  const flag = db.prepare("SELECT value FROM settings WHERE key = 'seeded'").get() as { value: string } | undefined;
  if (flag?.value === "1") return;
  runSeed();
}
