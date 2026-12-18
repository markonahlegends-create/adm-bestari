import PageTop from "@/components/PageTop";
import { PageHeader, StatCard, EmptyState } from "@/components/ui";
import JournalManager from "@/components/JournalManager";
import { all, get } from "@/lib/db";
import { listAccounts } from "@/lib/queries";
import { formatRp, formatDateShort } from "@/lib/format";
import { monthPeriod } from "@/lib/dates";
import { BookOpen, Scale, ListTree } from "lucide-react";

export const metadata = { title: "Jurnal Umum" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; source?: string }> }) {
  const sp = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const def = monthPeriod(today.slice(0, 7));
  const from = sp.from || def.from;
  const to = sp.to || def.to;

  const where = ["j.je_date >= ?", "j.je_date <= ?"];
  const params: unknown[] = [from, to];
  if (sp.source && sp.source !== "all") { where.push("j.source = ?"); params.push(sp.source); }

  const journals = await all<{ id: number; je_no: string; je_date: string; memo: string; ref: string; source: string; status: string }>(
    `SELECT j.id, j.je_no, j.je_date, j.memo, j.ref, j.source, j.status FROM journals j WHERE ${where.join(" AND ")} ORDER BY j.je_date DESC, j.id DESC LIMIT 400`,
    ...params
  );
  const lines = await all<{ id: number; journal_id: number; account_code: string; debit: number; credit: number; memo: string; account_name: string }>(
    `SELECT jl.id, jl.journal_id, jl.account_code, jl.debit, jl.credit, jl.memo, COALESCE(a.name, jl.account_code) AS account_name
       FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id LEFT JOIN accounts a ON a.code = jl.account_code
      WHERE ${where.join(" AND ")} ORDER BY jl.id`,
    ...params
  );
  const byJournal: Record<number, typeof lines> = {};
  for (const l of lines) (byJournal[l.journal_id] ??= []).push(l);
  const data = journals.map((j) => ({ ...j, lines: byJournal[j.id] || [] }));
  const totalDebit = lines.reduce((s, l) => s + Number(l.debit), 0);
  const totalCredit = lines.reduce((s, l) => s + Number(l.credit), 0);
  const manual = journals.filter((j) => j.source === "manual").length;
  const accounts = await listAccounts();
  const sources = await all<{ source: string; c: number }>("SELECT source, COUNT(*) AS c FROM journals GROUP BY source ORDER BY c DESC");

  return (
    <>
      <PageTop title="Jurnal Umum" subtitle="Semua jurnal otomatis dari dokumen dan transaksi, plus jurnal manual" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Jurnal Umum" desc="Setiap invoice, pembayaran, pembelian, transaksi kas, dan penyusutan tercatat sebagai jurnal berpasangan (double-entry)." />
        <div className="grid gap-3.5 sm:grid-cols-3">
          <StatCard label="Total debit periode" value={formatRp(totalDebit, { compact: true })} hint={`${journals.length} jurnal · ${lines.length} baris`} tone="navy" icon={<BookOpen className="h-4 w-4" />} />
          <StatCard label="Total kredit periode" value={formatRp(totalCredit, { compact: true })} hint={Math.abs(totalDebit - totalCredit) < 1 ? "Seimbang ✓" : "Tidak seimbang!"} tone={Math.abs(totalDebit - totalCredit) < 1 ? "green" : "rose"} icon={<Scale className="h-4 w-4" />} />
          <StatCard label="Jurnal manual" value={String(manual)} hint="Jurnal yang dibuat langsung di menu ini" tone="gold" icon={<ListTree className="h-4 w-4" />} />
        </div>
        {data.length === 0 ? (
          <EmptyState title="Belum ada jurnal pada periode ini" desc="Ubah rentang tanggal atau buat jurnal manual baru." />
        ) : (
          <JournalManager journals={data as never} accounts={accounts} from={from} to={to} sources={sources} />
        )}
      </main>
    </>
  );
}
