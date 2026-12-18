import PageTop from "@/components/PageTop";
import { PageHeader, SectionCard, StatCard } from "@/components/ui";
import BackupPanel from "@/components/BackupPanel";
import { all, get } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { formatDateShort } from "@/lib/format";
import { Database, ShieldAlert, Table2, Clock } from "lucide-react";

export const metadata = { title: "Data & Cadangan" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await getSession();
  const isSuper = session?.role === "super_admin";
  const tables = ["documents", "transactions", "journals", "journal_lines", "contacts", "products", "accounts", "letters", "ad_slots", "packages", "ad_deals", "assets", "payments", "users", "ledgers"];
  const counts = await Promise.all(tables.map(async (t) => ({ name: t, count: (await get<{ c: number }>(`SELECT COUNT(*) AS c FROM ${t}`))?.c ?? 0 })));
  const logs = await all<{ id: number; username: string; action: string; detail: string; created_at: string }>('SELECT id, "user" AS username, action, detail, created_at FROM activity_log ORDER BY id DESC LIMIT 30');
  const totalRows = counts.reduce((s, c) => s + c.count, 0);

  return (
    <>
      <PageTop title="Data & Cadangan" subtitle="Ekspor backup database, ringkasan tabel, dan jejak aktivitas" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Data & Cadangan" desc="Unduh seluruh data dalam format JSON untuk arsip atau migrasi. Backup hanya tersedia bagi Super Admin." />

        {!isSuper && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            <ShieldAlert className="h-5 w-5 shrink-0" /> Backup hanya dapat dilakukan oleh Super Admin.
          </div>
        )}

        <div className="grid gap-3.5 sm:grid-cols-3">
          <StatCard label="Total baris data" value={totalRows.toLocaleString("id-ID")} hint={`${counts.length} tabel`} tone="navy" icon={<Table2 className="h-4 w-4" />} />
          <StatCard label="Dokumen & transaksi" value={String((counts.find((c) => c.name === "documents")?.count ?? 0) + (counts.find((c) => c.name === "transactions")?.count ?? 0))} tone="gold" icon={<Database className="h-4 w-4" />} />
          <StatCard label="Entri log aktivitas" value={String((await get<{ c: number }>("SELECT COUNT(*) AS c FROM activity_log"))?.c ?? 0)} tone="green" icon={<Clock className="h-4 w-4" />} />
        </div>

        <SectionCard title="Cadangan (Backup)" desc="Unduh snapshot JSON lengkap database aplikasi">
          <div className="p-5">
            <BackupPanel isSuper={isSuper} />
          </div>
        </SectionCard>

        <div className="grid gap-4 xl:grid-cols-2">
          <SectionCard title="Ringkasan Tabel" desc="Jumlah baris per tabel">
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-b-[--radius] bg-[#1f2a44]/8 sm:grid-cols-3">
              {counts.map((c) => (
                <div key={c.name} className="bg-white px-4 py-3">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#5f6a7d]">{c.name}</p>
                  <p className="text-lg font-extrabold text-[#1f2a44]">{c.count.toLocaleString("id-ID")}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Jejak Aktivitas Terbaru" desc="30 aktivitas terakhir">
            <div className="max-h-[420px] overflow-y-auto">
              <table className="tbl">
                <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Detail</th></tr></thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td className="whitespace-nowrap text-[11px] text-[#5f6a7d]">{l.created_at?.replace("T", " ").slice(0, 16)}</td>
                      <td className="text-xs font-bold">{l.username}</td>
                      <td className="text-xs">{l.action}</td>
                      <td className="max-w-[180px] truncate text-[11px] text-[#5b6478]">{l.detail}</td>
                    </tr>
                  ))}
                  {logs.length === 0 && <tr><td colSpan={4} className="text-center text-xs italic text-[#5f6a7d]">Belum ada aktivitas.</td></tr>}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>
      </main>
    </>
  );
}
