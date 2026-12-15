import PageTop from "@/components/PageTop";
import ReportPeriod from "@/components/ReportPeriod";
import { profitLoss } from "@/lib/accounting";
import { getCompany } from "@/lib/queries";
import { formatRp, formatDate } from "@/lib/format";
import { currentMonth, monthPeriod, addMonths } from "@/lib/dates";
import { StatCard } from "@/components/ui";
import { TrendingUp, TrendingDown, Percent, Coins } from "lucide-react";

export const metadata = { title: "Laporan Laba Rugi" };
export const dynamic = "force-dynamic";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export default async function Page({ searchParams }: { searchParams: Promise<{ ym?: string; from?: string; to?: string; mode?: string }> }) {
  const sp = await searchParams;
  const ym = sp.ym || currentMonth();
  const { from, to } = monthPeriod(ym);
  const prevYm = addMonths(`${ym}-01`, -1).slice(0, 7);
  const prev = monthPeriod(prevYm);

  const cur = await profitLoss(from, to);
  const before = await profitLoss(prev.from, prev.to);
  const company = await getCompany();

  const prevMap = new Map<string, number>();
  for (const r of [...before.revenue, ...before.cogs, ...before.opex]) prevMap.set(r.code, r.amount);

  const row = (r: { code: string; name: string; amount: number }, bold = false) => {
    const p = prevMap.get(r.code) ?? 0;
    return (
      <tr key={r.code} className={bold ? "font-bold" : ""}>
        <td className="font-mono text-[11px] text-[#8d97ab]">{r.code}</td>
        <td>{r.name}</td>
        <td className="num">{formatRp(r.amount)}</td>
        <td className="num text-[#6b7488]">{p ? formatRp(p) : "—"}</td>
        <td className={`num text-xs ${p && r.amount < p ? "text-rose-600" : "text-emerald-700"}`}>{p ? `${(((r.amount - p) / p) * 100).toFixed(1)}%` : "—"}</td>
      </tr>
    );
  };
  const subtotalRow = (label: string, amount: number, strong = false, tone = "") => (
    <tr className={`${strong ? "bg-[#f4efe4]" : "bg-[#faf7f0]"} font-bold ${tone}`}>
      <td />
      <td>{label}</td>
      <td className="num">{formatRp(amount)}</td>
      <td className="num text-[#6b7488]">{strong ? "" : ""}</td>
      <td />
    </tr>
  );

  const margin = cur.totalRevenue > 0 ? (cur.netProfit / cur.totalRevenue) * 100 : 0;

  return (
    <>
      <PageTop title="Laporan Laba Rugi" subtitle="Income Statement — pendapatan, HPP, beban, dan laba bersih" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <ReportPeriod
          path="/laporan/laba-rugi"
          fields={[{ name: "ym", label: "Periode bulan", type: "month", value: ym }]}
        />

        <div className="grid gap-3.5 print:hidden sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total pendapatan" value={formatRp(cur.totalRevenue, { compact: true })} tone="green" icon={<TrendingUp className="h-4 w-4" />} />
          <StatCard label="Laba kotor" value={formatRp(cur.grossProfit, { compact: true })} hint={`HPP ${formatRp(cur.totalCogs, { compact: true })}`} tone="navy" icon={<Coins className="h-4 w-4" />} />
          <StatCard label="Total beban operasional" value={formatRp(cur.totalOpex, { compact: true })} tone="brand" icon={<TrendingDown className="h-4 w-4" />} />
          <StatCard label="Laba bersih" value={formatRp(cur.netProfit, { compact: true })} hint={`Margin ${margin.toFixed(1)}%`} tone={cur.netProfit >= 0 ? "gold" : "rose"} icon={<Percent className="h-4 w-4" />} />
        </div>

        <article className="sheet mx-auto max-w-[900px] !min-h-0">
          <header className="mb-6 border-b-2 border-[#1f2a44] pb-4 text-center">
            <h1 className="text-xl font-extrabold tracking-wide text-[#1f2a44]">{company.name}</h1>
            <p className="mt-0.5 text-[13px] font-bold uppercase tracking-[0.25em] text-[#a63d28]">Laporan Laba Rugi</p>
            <p className="mt-1 text-xs text-[#5b6478]">Untuk periode {MONTHS[Number(ym.slice(5, 7)) - 1]} {ym.slice(0, 4)} · {formatDate(from)} – {formatDate(to)}</p>
          </header>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1f2a44]/20 text-left text-[11px] uppercase tracking-wider text-[#6b7488]">
                <th className="w-16 pb-2">Kode</th>
                <th className="pb-2">Keterangan</th>
                <th className="pb-2 text-right">Periode ini</th>
                <th className="pb-2 text-right">Bulan lalu</th>
                <th className="pb-2 text-right">Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2a44]/5">
              <tr className="bg-[#1f2a44] text-white"><td colSpan={5} className="!py-2 text-[11px] font-extrabold uppercase tracking-[0.16em]">Pendapatan</td></tr>
              {cur.revenue.length === 0 ? <tr><td colSpan={5} className="text-center text-xs italic text-[#8d97ab]">Belum ada pendapatan pada periode ini.</td></tr> : cur.revenue.map((r) => row(r))}
              {subtotalRow("Total Pendapatan", cur.totalRevenue)}

              <tr className="bg-[#1f2a44] text-white"><td colSpan={5} className="!py-2 text-[11px] font-extrabold uppercase tracking-[0.16em]">Harga Pokok Penjualan</td></tr>
              {cur.cogs.length === 0 ? <tr><td colSpan={5} className="text-center text-xs italic text-[#8d97ab]">Tidak ada HPP pada periode ini.</td></tr> : cur.cogs.map((r) => row(r))}
              {subtotalRow("Total Harga Pokok Penjualan", cur.totalCogs)}
              <tr className="bg-[#f4efe4] text-base font-extrabold text-[#1f2a44]"><td /><td>LABA KOTOR</td><td className="num">{formatRp(cur.grossProfit)}</td><td className="num text-[#6b7488]">{formatRp(before.grossProfit)}</td><td /></tr>

              <tr className="bg-[#1f2a44] text-white"><td colSpan={5} className="!py-2 text-[11px] font-extrabold uppercase tracking-[0.16em]">Beban Operasional</td></tr>
              {cur.opex.length === 0 ? <tr><td colSpan={5} className="text-center text-xs italic text-[#8d97ab]">Tidak ada beban operasional pada periode ini.</td></tr> : cur.opex.map((r) => row(r))}
              {subtotalRow("Total Beban Operasional", cur.totalOpex)}

              <tr className={`${cur.netProfit >= 0 ? "bg-[#2f6b4a] text-white" : "bg-[#a63d28] text-white"} text-base font-extrabold`}>
                <td />
                <td className="!py-2.5">LABA (RUGI) BERSIH</td>
                <td className="num !py-2.5">{formatRp(cur.netProfit)}</td>
                <td className="num !py-2.5 opacity-80">{formatRp(before.netProfit)}</td>
                <td />
              </tr>
            </tbody>
          </table>

          <footer className="mt-8 grid grid-cols-3 gap-4 text-center text-xs text-[#5b6478]">
            {[
              ["Dibuat oleh", "Bagian Keuangan"],
              ["Diperiksa oleh", "Kepala Administrasi"],
              ["Disetujui oleh", company.director_name || "Direktur Utama"],
            ].map(([role, name]) => (
              <div key={role}>
                <p>{role}</p>
                <div className="mt-12 border-t border-[#1f2a44]/40 pt-1 font-bold text-[#1f2a44]">{name}</div>
              </div>
            ))}
          </footer>
        </article>
      </main>
    </>
  );
}
