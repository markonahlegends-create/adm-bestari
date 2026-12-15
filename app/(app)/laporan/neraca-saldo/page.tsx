import PageTop from "@/components/PageTop";
import ReportPeriod from "@/components/ReportPeriod";
import { trialBalance } from "@/lib/accounting";
import { getCompany } from "@/lib/queries";
import { formatRp, formatDate } from "@/lib/format";
import { StatCard } from "@/components/ui";

export const metadata = { title: "Neraca Saldo" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const sp = await searchParams;
  const asOf = sp.d || new Date().toISOString().slice(0, 10);
  const tb = await trialBalance(asOf);
  const company = await getCompany();
  const rows = tb.rows.filter((r) => r.debit !== 0 || r.credit !== 0);
  const diff = Math.round((tb.totalDebit - tb.totalCredit) * 100) / 100;

  return (
    <>
      <PageTop title="Neraca Saldo" subtitle="Trial Balance — saldo debit dan kredit seluruh akun" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <ReportPeriod path="/laporan/neraca-saldo" fields={[{ name: "d", label: "Per tanggal", type: "date", value: asOf }]} />

        <div className="grid gap-3.5 print:hidden sm:grid-cols-3">
          <StatCard label="Total debit" value={formatRp(tb.totalDebit, { compact: true })} tone="navy" />
          <StatCard label="Total kredit" value={formatRp(tb.totalCredit, { compact: true })} tone="brand" />
          <StatCard label="Status keseimbangan" value={Math.abs(diff) < 1 ? "Seimbang ✓" : formatRp(diff)} tone={Math.abs(diff) < 1 ? "green" : "rose"} hint={Math.abs(diff) < 1 ? "Pembukuan berpasangan benar" : "Ada selisih yang perlu diperiksa"} />
        </div>

        <article className="sheet mx-auto max-w-[900px] !min-h-0">
          <header className="mb-5 border-b-2 border-[#1f2a44] pb-4 text-center">
            <h1 className="text-xl font-extrabold tracking-wide text-[#1f2a44]">{company.name}</h1>
            <p className="mt-0.5 text-[13px] font-bold uppercase tracking-[0.25em] text-[#a63d28]">Neraca Saldo</p>
            <p className="mt-1 text-xs text-[#5b6478]">Per tanggal {formatDate(asOf)}</p>
          </header>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-[#1f2a44]/25 text-left text-[11px] uppercase tracking-wider text-[#6b7488]">
                <th className="w-8 pb-2 text-center">No</th>
                <th className="w-16 pb-2">Kode</th>
                <th className="pb-2">Nama Akun</th>
                <th className="pb-2 text-right">Debit</th>
                <th className="pb-2 text-right">Kredit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2a44]/5">
              {rows.map((r, i) => (
                <tr key={r.code}>
                  <td className="text-center text-[11px] text-[#8d97ab]">{i + 1}</td>
                  <td className="font-mono text-[11px] font-bold text-[#a63d28]">{r.code}</td>
                  <td className="font-medium text-[#1f2a44]">{r.name}</td>
                  <td className="num">{r.debit ? formatRp(r.debit) : "—"}</td>
                  <td className="num">{r.credit ? formatRp(r.credit) : "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#1f2a44] bg-[#1f2a44] text-white">
                <td colSpan={3} className="!py-2 text-xs font-extrabold uppercase tracking-[0.16em]">Total</td>
                <td className="num !py-2 font-extrabold">{formatRp(tb.totalDebit)}</td>
                <td className="num !py-2 font-extrabold">{formatRp(tb.totalCredit)}</td>
              </tr>
            </tfoot>
          </table>

          {Math.abs(diff) >= 1 && (
            <p className="mt-4 rounded-lg bg-rose-50 px-4 py-2.5 text-center text-xs font-bold text-rose-700">⚠ Selisih debit–kredit {formatRp(diff)} — periksa jurnal manual atau saldo awal akun.</p>
          )}
        </article>
      </main>
    </>
  );
}
