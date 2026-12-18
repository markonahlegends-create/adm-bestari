// Menyiapkan skema + data awal PostgreSQL (dipanggil saat build di Vercel).
// Tanpa DATABASE_URL, skrip ini tidak melakukan apa-apa. Bila basis data
// belum bisa dijangkau, build tidak digagalkan: aplikasi tetap menyiapkan
// skema + seed secara malas (lazy) pada permintaan pertama.
import { ensureDb, closeDb } from "../lib/db";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.SUPABASE_DB_URL;
  if (!url) {
    console.log("[prepare-db] DATABASE_URL tidak diset — migrasi/seed dilewati.");
    return;
  }
  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      console.log(`[prepare-db] Menyiapkan skema & data awal (percobaan ${attempt})…`);
      await ensureDb();
      await closeDb();
      console.log("[prepare-db] Selesai.");
      return;
    } catch (e) {
      lastErr = e;
      try {
        await closeDb();
      } catch {
        /* abaikan */
      }
      await sleep(2000 * attempt);
    }
  }
  console.warn(
    "[prepare-db] Peringatan: gagal menjangkau basis data saat build; aplikasi akan menyiapkan skema + seed saat permintaan pertama.",
    lastErr instanceof Error ? lastErr.message : lastErr
  );
}

main().catch((e) => {
  console.warn("[prepare-db] Peringatan tak terduga:", e instanceof Error ? e.message : e);
  process.exitCode = 0;
});
