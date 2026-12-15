// Menyiapkan skema + data awal PostgreSQL (dipanggil saat build di Vercel).
// Tanpa DATABASE_URL, skrip ini tidak melakukan apa-apa.
import { ensureDb, closeDb } from "../lib/db";

async function main() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.SUPABASE_DB_URL;
  if (!url) {
    console.log("[prepare-db] DATABASE_URL tidak diset — migrasi/seed dilewati.");
    return;
  }
  console.log("[prepare-db] Menyiapkan skema & data awal…");
  await ensureDb();
  await closeDb();
  console.log("[prepare-db] Selesai.");
}

main().catch((e) => {
  console.error("[prepare-db] Gagal:", e);
  process.exit(1);
});
