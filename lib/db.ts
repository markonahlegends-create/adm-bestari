import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import { runSeed, ensureMomentCatalog, ensureSlotCatalog, ensurePosterTable, ensurePosterCatalog } from "./seed";

// ─────────────────────────────────────────────────────────────
//  Adm Bestari — Lapisan Basis Data (PostgreSQL / Supabase)
//
//  • Produksi / Vercel : PostgreSQL Supabase melalui variabel DATABASE_URL
//    (pakai connection string pooler Supavisor, mis. port 6543).
//  • Lokal / preview   : fallback PGlite (Postgres WASM) di data/pglite,
//    sehingga tidak perlu server Postgres saat pengembangan.
//  Semua SQL ditulis dengan placeholder `?` dan nama tabel tanpa schema;
//  adapter ini mengubahnya ke `$1..$n` dan memberi prefix schema.
// ─────────────────────────────────────────────────────────────

export const DB_SCHEMA = process.env.PG_SCHEMA || "adm_bestari";
const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.SUPABASE_DB_URL || "";

type QueryResult = { rows: Record<string, unknown>[]; rowCount: number };
type Executor = (sql: string, params: unknown[]) => Promise<QueryResult>;

export interface RunResult {
  changes: number;
  lastInsertRowid: number;
}

const TABLES = [
  "settings", "counters", "users", "company", "brands", "contacts", "products", "accounts", "taxes",
  "documents", "payments", "transactions", "journals", "journal_lines", "letters", "assets",
  "ledgers", "ad_slots", "packages", "ad_deals", "activity_log", "poster_ads",
];
const TABLES_WITH_ID = new Set(TABLES.filter((t) => !["settings", "counters", "brands"].includes(t)));

// ── Menyimpan eksekutor transaksi aktif (per async context) ──
const txStore = new AsyncLocalStorage<Executor>();
// ── Penanda konteks inisialisasi (migrasi + seed) agar tidak deadlock ──
const initStore = new AsyncLocalStorage<boolean>();

// ── Konversi SQL bergaya SQLite ke PostgreSQL ────────────────
const TABLE_RE = new RegExp(`(?<![\\w.])(FROM|JOIN|INTO|UPDATE)\\s+(${TABLES.join("|")})\\b`, "gi");

function qualify(sql: string): string {
  return sql.replace(TABLE_RE, (_m, kw: string, tbl: string) => `${kw} ${DB_SCHEMA}.${tbl}`);
}

function toPgParams(sql: string): string {
  let out = "";
  let n = 0;
  let inQuote = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inQuote = !inQuote;
      out += ch;
      continue;
    }
    if (!inQuote && ch === "?") {
      n++;
      out += `$${n}`;
      continue;
    }
    out += ch;
  }
  return out;
}

function withReturning(sql: string): string {
  if (/^\s*INSERT\s+INTO/i.test(sql) && !/\bRETURNING\b/i.test(sql)) {
    const m = sql.match(/INSERT\s+INTO\s+(?:[\w"]+\.)?(\w+)/i);
    if (m && TABLES_WITH_ID.has(m[1].toLowerCase())) {
      return `${sql.trimEnd().replace(/;+$/, "")} RETURNING id`;
    }
  }
  return sql;
}

function prepare(sql: string): string {
  return withReturning(toPgParams(qualify(sql)));
}

// ── Koneksi: pg (Supabase) atau PGlite (lokal) ───────────────
interface PgLikePool {
  query(text: string, values?: unknown[]): Promise<{ rows: unknown[]; rowCount: number | null }>;
  connect(): Promise<{ query(text: string, values?: unknown[]): Promise<{ rows: unknown[]; rowCount: number | null }>; release(): void }>;
  end(): Promise<void>;
  on(event: string, cb: (err: unknown) => void): void;
}
interface PgliteLike {
  query(text: string, params?: unknown[]): Promise<{ rows: unknown[]; affectedRows?: number }>;
  exec(sql: string): Promise<unknown>;
  transaction<T>(fn: (tx: { query(text: string, params?: unknown[]): Promise<{ rows: unknown[]; affectedRows?: number }> }) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

interface DbState {
  kind: "pg" | "pglite";
  pool?: PgLikePool;
  pglite?: PgliteLike;
  exec: Executor;
  ready?: Promise<void>;
  txChain: Promise<unknown>;
  initErrors: string[];
}

declare global {
  // eslint-disable-next-line no-var
  var __admBestariDbState: DbState | undefined;
}

function normalizeParam(p: unknown): unknown {
  if (p === undefined) return null;
  if (typeof p === "boolean") return p ? 1 : 0;
  if (typeof p === "bigint") return Number(p);
  return p;
}

function state(): DbState {
  if (globalThis.__admBestariDbState) return globalThis.__admBestariDbState;
  const st: DbState = {
    kind: DATABASE_URL ? "pg" : "pglite",
    txChain: Promise.resolve(),
    initErrors: [],
    exec: async () => {
      throw new Error("Basis data belum diinisialisasi.");
    },
  };
  globalThis.__admBestariDbState = st;
  return st;
}

// Kandidat host pooler Supabase (aws-0 / aws-1) — bila satu gagal, coba lainnya.
function urlCandidates(url: string): string[] {
  const out = [url];
  if (/aws-0-[a-z0-9-]+\.pooler\.supabase\.com/.test(url)) out.push(url.replace(/aws-0-/, "aws-1-"));
  if (/aws-1-[a-z0-9-]+\.pooler\.supabase\.com/.test(url)) out.push(url.replace(/aws-1-/, "aws-0-"));
  return out;
}

async function initPg(st: DbState): Promise<void> {
  const pg = await import("pg");
  // int8 (COUNT) → number, bukan string
  pg.types.setTypeParser(20, (v: string) => parseInt(v, 10));
  pg.types.setTypeParser(1700, (v: string) => parseFloat(v));
  const urls = urlCandidates(DATABASE_URL);
  let lastErr: unknown = null;
  for (const url of urls) {
    let pool: PgLikePool | null = null;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const Pool = (pg as any).Pool ?? (pg as any).default?.Pool;
      pool = new Pool({
        connectionString: url,
        ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
        max: 5,
        idleTimeoutMillis: 15_000,
        connectionTimeoutMillis: 10_000,
        allowExitOnIdle: true,
      }) as PgLikePool;
      pool.on("error", () => {});
      await pool.query("SELECT 1");
      st.pool = pool;
      st.exec = async (sql: string, params: unknown[]) => {
        const r = await pool!.query(sql, params.map(normalizeParam));
        return { rows: r.rows as Record<string, unknown>[], rowCount: r.rowCount ?? 0 };
      };
      return;
    } catch (e) {
      lastErr = e;
      try {
        await pool?.end();
      } catch {
        /* abaikan */
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Gagal terhubung ke PostgreSQL.");
}

async function initPglite(st: DbState): Promise<void> {
  const { PGlite } = await import("@electric-sql/pglite");
  const path = await import("node:path");
  const fs = await import("node:fs");
  const dir = path.join(process.cwd(), "data", "pglite");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir) as unknown as PgliteLike;
  await db.query("SELECT 1");
  st.pglite = db;
  st.exec = async (sql: string, params: unknown[]) => {
    const r = await db.query(sql, params.map(normalizeParam));
    return { rows: r.rows as Record<string, unknown>[], rowCount: r.affectedRows ?? r.rows.length };
  };
}

const DDL = `
CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.counters (key TEXT PRIMARY KEY, value INTEGER NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'staff',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT '',
  last_login TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.company (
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
  default_tax_rate DOUBLE PRECISION NOT NULL DEFAULT 11,
  invoice_prefix TEXT NOT NULL DEFAULT 'INV',
  receipt_prefix TEXT NOT NULL DEFAULT 'KWT',
  letter_prefix TEXT NOT NULL DEFAULT 'SRT',
  quote_prefix TEXT NOT NULL DEFAULT 'PNW',
  delivery_prefix TEXT NOT NULL DEFAULT 'SJ',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.brands (key TEXT PRIMARY KEY, data TEXT NOT NULL DEFAULT '{}');

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.contacts (
  id SERIAL PRIMARY KEY,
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

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.products (
  id SERIAL PRIMARY KEY,
  sku TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'jasa',
  unit TEXT NOT NULL DEFAULT 'paket',
  price DOUBLE PRECISION NOT NULL DEFAULT 0,
  cost DOUBLE PRECISION NOT NULL DEFAULT 0,
  stock DOUBLE PRECISION NOT NULL DEFAULT 0,
  min_stock DOUBLE PRECISION NOT NULL DEFAULT 0,
  taxable INTEGER NOT NULL DEFAULT 1,
  description TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.accounts (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  normal TEXT NOT NULL,
  group_name TEXT NOT NULL DEFAULT '',
  is_cash INTEGER NOT NULL DEFAULT 0,
  opening_balance DOUBLE PRECISION NOT NULL DEFAULT 0,
  system INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.taxes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'ppn',
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.documents (
  id SERIAL PRIMARY KEY,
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
  subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
  discount_total DOUBLE PRECISION NOT NULL DEFAULT 0,
  tax_total DOUBLE PRECISION NOT NULL DEFAULT 0,
  total DOUBLE PRECISION NOT NULL DEFAULT 0,
  paid DOUBLE PRECISION NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  terms TEXT NOT NULL DEFAULT '',
  meta TEXT NOT NULL DEFAULT '{}',
  source_id INTEGER,
  created_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_documents_kind ON ${DB_SCHEMA}.documents(kind);
CREATE INDEX IF NOT EXISTS idx_documents_contact ON ${DB_SCHEMA}.documents(contact_id);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.payments (
  id SERIAL PRIMARY KEY,
  document_id INTEGER NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  pay_date TEXT NOT NULL DEFAULT '',
  amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  method TEXT NOT NULL DEFAULT 'Transfer Bank',
  account_code TEXT NOT NULL DEFAULT '11020',
  reference TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.transactions (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL,
  trx_no TEXT NOT NULL DEFAULT '',
  trx_date TEXT NOT NULL DEFAULT '',
  brand TEXT NOT NULL DEFAULT '',
  contact_id INTEGER,
  category TEXT NOT NULL DEFAULT '',
  account_code TEXT NOT NULL DEFAULT '11010',
  amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT '',
  reference TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  doc_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON ${DB_SCHEMA}.transactions(trx_date);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.journals (
  id SERIAL PRIMARY KEY,
  je_no TEXT NOT NULL,
  je_date TEXT NOT NULL DEFAULT '',
  memo TEXT NOT NULL DEFAULT '',
  ref TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'manual',
  source_id INTEGER,
  status TEXT NOT NULL DEFAULT 'posted',
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.journal_lines (
  id SERIAL PRIMARY KEY,
  journal_id INTEGER NOT NULL,
  account_code TEXT NOT NULL,
  debit DOUBLE PRECISION NOT NULL DEFAULT 0,
  credit DOUBLE PRECISION NOT NULL DEFAULT 0,
  memo TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_journal_lines_journal ON ${DB_SCHEMA}.journal_lines(journal_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account ON ${DB_SCHEMA}.journal_lines(account_code);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.letters (
  id SERIAL PRIMARY KEY,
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

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.assets (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Peralatan Kantor',
  purchase_date TEXT NOT NULL DEFAULT '',
  cost DOUBLE PRECISION NOT NULL DEFAULT 0,
  salvage DOUBLE PRECISION NOT NULL DEFAULT 0,
  life_months INTEGER NOT NULL DEFAULT 48,
  account_code TEXT NOT NULL DEFAULT '12100',
  notes TEXT NOT NULL DEFAULT '',
  dep_months INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.ledgers (
  id SERIAL PRIMARY KEY,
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

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.ad_slots (
  id SERIAL PRIMARY KEY,
  brand TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  placement TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  rate DOUBLE PRECISION NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT '/ bulan',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.packages (
  id SERIAL PRIMARY KEY,
  brand TEXT NOT NULL,
  name TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT '',
  price DOUBLE PRECISION NOT NULL DEFAULT 0,
  period TEXT NOT NULL DEFAULT '/ bulan',
  description TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL DEFAULT '[]',
  featured INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  moment_detail TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.ad_deals (
  id SERIAL PRIMARY KEY,
  deal_no TEXT NOT NULL,
  brand TEXT NOT NULL,
  contact_id INTEGER,
  package_id INTEGER,
  slot_ids TEXT NOT NULL DEFAULT '[]',
  title TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  end_date TEXT NOT NULL DEFAULT '',
  value DOUBLE PRECISION NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  notes TEXT NOT NULL DEFAULT '',
  doc_id INTEGER,
  created_at TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.poster_ads (
  id SERIAL PRIMARY KEY,
  brand TEXT NOT NULL DEFAULT 'swara-bestari',
  name TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  href TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_poster_ads_brand ON ${DB_SCHEMA}.poster_ads(brand, sort);

CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.activity_log (
  id SERIAL PRIMARY KEY,
  "user" TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ''
);
`;

// Cek cepat (satu kueri) apakah tabel inti sudah ada — menghindari DDL berulang
// pada setiap cold start serverless.
async function schemaReady(st: DbState): Promise<boolean> {
  const sql =
    "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = $1 AND table_name IN ('users','documents','journal_lines','settings')";
  const r = st.kind === "pg" ? await st.pool!.query(sql, [DB_SCHEMA]) : await st.pglite!.query(sql, [DB_SCHEMA]);
  return Number((r.rows[0] as { n?: number } | undefined)?.n ?? 0) === 4;
}

async function migrate(st: DbState): Promise<void> {
  if (st.kind === "pg") {
    const client = await st.pool!.connect();
    try {
      if (await schemaReady(st)) return;
      // Buat skema hanya bila belum ada — role aplikasi mungkin tidak berhak
      // menjalankan CREATE SCHEMA bila skema sudah tersedia.
      const found = await client.query("SELECT 1 FROM information_schema.schemata WHERE schema_name = $1", [DB_SCHEMA]);
      if (found.rows.length === 0) {
        await client.query(`CREATE SCHEMA IF NOT EXISTS "${DB_SCHEMA.replace(/"/g, '""')}"`);
      }
      await client.query(DDL);
    } finally {
      client.release();
    }
  } else {
    if (await schemaReady(st)) return;
    await st.pglite!.exec(`CREATE SCHEMA IF NOT EXISTS ${DB_SCHEMA};\n${DDL}`);
  }
}

async function seedIfEmpty(st: DbState): Promise<void> {
  // Seed dianggap tuntas hanya bila penanda "seeded" ada DAN tabel inti berisi.
  const row = await st.exec(
    prepare("SELECT value FROM settings WHERE key = ?"),
    ["seeded"]
  );
  const flag = row.rows[0] as { value?: string } | undefined;
  if (flag?.value === "1") {
    const chk = await st.exec(prepare("SELECT count(*)::int AS n FROM accounts"), []);
    if (Number((chk.rows[0] as { n?: number })?.n ?? 0) > 0) return;
  }
  if (st.kind === "pg") {
    // Kunci advisory transaksi agar dua instance serverless tidak melakukan seed ganda.
    await tx(async () => {
      await get("SELECT pg_advisory_xact_lock(773311)");
      await wipePartial();
      await runSeed();
    });
    return;
  }
  await wipePartial();
  await runSeed();
}

// Membersihkan sisa seed yang terputus (mis. data parsial) sebelum seed ulang.
// Memakai eksekutor aktif (transaksi) agar seluruhnya atomik.
async function wipePartial(): Promise<void> {
  // Urutan terbalik menghormati foreign key; migrate() sudah memastikan semua tabel ada.
  for (const t of [...TABLES].reverse()) await run(`DELETE FROM ${t}`);
}

/** Pastikan koneksi, skema, dan data awal siap. Dipanggil otomatis sebelum kueri pertama. */
export async function ensureDb(): Promise<void> {
  const st = state();
  if (initStore.getStore()) return; // sudah di dalam proses inisialisasi (hindari deadlock)
  if (!st.ready) {
    st.ready = initStore.run(true, async () => {
      if (st.kind === "pg") await initPg(st);
      else await initPglite(st);
      await migrate(st);
      await ensurePosterTable(); // tabel baru di DB lama (migrate melewati DDL bila tabel inti ada)
      await seedIfEmpty(st);
      await ensureMomentCatalog();
      await ensureSlotCatalog();
      await ensurePosterCatalog();
    }).catch((e) => {
      st.ready = undefined;
      throw e;
    });
  }
  return st.ready;
}

async function currentExec(): Promise<Executor> {
  const inTx = txStore.getStore();
  if (inTx) return inTx;
  await ensureDb();
  return state().exec;
}

export async function all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
  const exec = await currentExec();
  const res = await exec(prepare(sql), params);
  return res.rows.map((r) => ({ ...r })) as T[];
}

export async function get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined> {
  const exec = await currentExec();
  const res = await exec(prepare(sql), params);
  const row = res.rows[0];
  return row ? ({ ...row } as T) : undefined;
}

export async function run(sql: string, ...params: unknown[]): Promise<RunResult> {
  const exec = await currentExec();
  const res = await exec(prepare(sql), params);
  const first = res.rows[0] as { id?: number | string } | undefined;
  return {
    changes: res.rowCount,
    lastInsertRowid: first?.id !== undefined ? Number(first.id) : 0,
  };
}

export async function tx<T>(fn: () => Promise<T>): Promise<T> {
  if (txStore.getStore()) return fn();
  await ensureDb();
  const st = state();
  if (st.kind === "pg") {
    const client = await st.pool!.connect();
    try {
      await client.query("BEGIN");
      const exec: Executor = async (sql, params) => {
        const r = await client.query(sql, params.map(normalizeParam));
        return { rows: r.rows as Record<string, unknown>[], rowCount: r.rowCount ?? 0 };
      };
      const out = await txStore.run(exec, fn);
      await client.query("COMMIT");
      return out;
    } catch (e) {
      try {
        await client.query("ROLLBACK");
      } catch {
        /* abaikan */
      }
      throw e;
    } finally {
      client.release();
    }
  }
  // PGlite: satu koneksi — antrekan transaksi agar tidak bertumpuk
  const doTx = async (): Promise<T> => {
    let out!: T;
    await st.pglite!.transaction(async (t) => {
      const exec: Executor = async (sql, params) => {
        const r = await t.query(sql, params.map(normalizeParam));
        return { rows: r.rows as Record<string, unknown>[], rowCount: r.affectedRows ?? r.rows.length };
      };
      out = await txStore.run(exec, fn);
    });
    return out;
  };
  const chain = st.txChain.then(doTx, doTx);
  st.txChain = chain.catch(() => undefined);
  return chain;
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

export async function settingGet(key: string, fallback = ""): Promise<string> {
  const row = await get<{ value: string }>("SELECT value FROM settings WHERE key = ?", key);
  return row?.value ?? fallback;
}

export async function settingSet(key: string, value: string): Promise<void> {
  await run(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value
  );
}

export async function nextNumber(prefix: string, pad = 4): Promise<string> {
  const row = await get<{ value: number }>("SELECT value FROM counters WHERE key = ?", prefix);
  const next = (row ? Number(row.value) : 0) + 1;
  await run(
    "INSERT INTO counters (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    prefix,
    next
  );
  return String(next).padStart(pad, "0");
}

export async function logActivity(user: string, action: string, detail = ""): Promise<void> {
  try {
    await run(
      'INSERT INTO activity_log ("user", action, detail, created_at) VALUES (?, ?, ?, ?)',
      user,
      action,
      detail,
      new Date().toISOString()
    );
  } catch {
    /* pencatatan log tidak boleh menggagalkan operasi utama */
  }
}

/** Dialek database aktif — untuk diagnosa/pengujian. */
export function dbDialect(): "postgres" {
  return "postgres";
}

/** Tutup koneksi (dipakai skrip/CLI). */
export async function closeDb(): Promise<void> {
  const st = globalThis.__admBestariDbState;
  if (!st) return;
  if (st.pool) await st.pool.end();
  if (st.pglite) await st.pglite.close();
  globalThis.__admBestariDbState = undefined;
}
