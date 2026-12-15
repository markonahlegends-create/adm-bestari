import { NextResponse } from "next/server";
import { all, DB_SCHEMA } from "@/lib/db";

export const dynamic = "force-dynamic";

// Pemeriksaan kesehatan ringan: memastikan koneksi basis data hidup dan
// data awal tersedia. Tidak mengembalikan data bisnis apa pun.
export async function GET() {
  try {
    const rows = await all<{ documents: number; accounts: number }>(
      "SELECT (SELECT count(*)::int FROM documents) AS documents, (SELECT count(*)::int FROM accounts) AS accounts"
    );
    const r = rows[0] ?? { documents: 0, accounts: 0 };
    return NextResponse.json({
      ok: true,
      engine: process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.SUPABASE_DB_URL ? "postgres" : "pglite",
      schema: DB_SCHEMA,
      seeded: r.accounts > 0,
      documents: r.documents,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "unknown" },
      { status: 503 }
    );
  }
}
