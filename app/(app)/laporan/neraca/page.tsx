import PageTop from "@/components/PageTop";
import ReportPeriod from "@/components/ReportPeriod";
import { balanceSheet } from "@/lib/accounting";
import { getCompany } from "@/lib/queries";
import { formatRp, formatDate } from "@/lib/format";
import { StatCard } from "@/components/ui";

export const metadata = { title: "Neraca" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const sp = await searchParams;
  const asOf = sp.d || new Date().toISOString().slice(0, 10);
  const bs = await balanceSheet(asOf);
  const company = await getCompany();
  const diff = Math.round((bs.totalAssets - bs.totalLiabilitiesAndEquity) * 100) / 100;

  const grp = (rows: { code: string; name: string; group: string; amount: number }[]) => {
    const m = new Map<string, typeof rows>();
    for (const r of rows) { if (!m.has(r.group)) m.set(r.group, []); m.get(r.group)!.push(r); }
    return [...m.entries()];
  };

  const Section = ({ label, rows, total, tone }: { label: string; rows: { code: string; name: string; group: string; amount: number }[]; total: number; tone: string }) => (
    <div className="mb-4">
      <div className={`flex items-center justify-between rounded-t-lg px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white ${tone}`}>
        <span>{label}</span><span className="tabular-nums">{formatRp(total)}</span>
      </div>
      <div className="rounded-b-lg border border-t-0 border-[#1f2a44]/12">
        {grp(rows).map(([group, items]) => (
          <div key={group}>
            <p className="bg-[#faf7f0] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6b7488]">{group}</p>
            {items.map((r) => (
              <div key={r.code} className="flex items-center justify-between border-t border-[#1f2a44]/5 px-3 py-1.5 text-sm">
                <span className="flex items-center gap-2"><span className="font-mono text-[10px] text-[#8d97ab]">{r.code}</span><span className="font-medium text-[#1f2a44]">{r.name}</span></span>
                <span className="tabular-nums font-semibold text-[#1f2a44]">{formatRp(r.amount)}</span>
              </div>
            ))}
          </div>
        ))}
        {rows.length === 0 && <p className="px-3 py-3 text-center text-xs italic text-[#8d97ab]">Tidak ada saldo.</p>}
      </div>
    </div>
  );

  return (
    <>
      <PageTop title="Neraca" subtitle="Balance Sheet — posisi aset, kewajiban, dan ekuitas" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <ReportPeriod path="/laporan/neraca" fields={[{ name: "d", label: "Per tanggal", type: "date", value: asOf }]} />

        <div className="grid gap-3.5 print:hidden sm:grid-cols-3">
          <StatCard label="Total aset" value={formatRp(bs.totalAssets, { compact: true })} tone="navy" />
          <StatCard label="Total kewajiban" value={formatRp(bs.totalLiabilities, { compact: true })} tone="brand" />
          <StatCard label="Total ekuitas" value={formatRp(bs.totalEquity, { compact: true })} tone="gold" hint={Math.abs(diff) < 1 ? "Neraca seimbang ✓" : `Selisih ${formatRp(diff)}`} />
        </div>

        <article className="sheet mx-auto max-w-[1000px] !min-h-0">
          <header className="mb-6 border-b-2 border-[#1f2a44] pb-4 text-center">
            <h1 className="text-xl font-extrabold tracking-wide text-[#1f2a44]">{company.name}</h1>
            <p className="mt-0.5 text-[13px] font-bold uppercase tracking-[0.25em] text-[#a63d28]">Neraca · Balance Sheet</p>
            <p className="mt-1 text-xs text-[#5b6478]">Per tanggal {formatDate(asOf)}</p>
          </header>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <Section label="Aset" rows={bs.assets} total={bs.totalAssets} tone="bg-[#1f2a44]" />
              <div className="flex items-center justify-between rounded-lg bg-[#1f2a44] px-3 py-2.5 text-base font-extrabold text-white">
                <span>TOTAL ASET</span><span className="tabular-nums">{formatRp(bs.totalAssets)}</span>
              </div>
            </div>
            <div>
              <Section label="Kewajiban" rows={bs.liabilities} total={bs.totalLiabilities} tone="bg-[#a63d28]" />
              <div className="mb-4 flex items-center justify-between rounded-lg bg-[#a63d28] px-3 py-2 text-sm font-extrabold text-white">
                <span>Total Kewajiban</span><span className="tabular-nums">{formatRp(bs.totalLiabilities)}</span>
              </div>

              <div className="mb-1 rounded-t-lg bg-[#b08736] px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white">
                <div className="flex items-center justify-between"><span>Ekuitas</span><span className="tabular-nums">{formatRp(bs.totalEquity)}</span></div>
              </div>
              <div className="rounded-b-lg border border-t-0 border-[#1f2a44]/12">
                {grp(bs.equity).map(([group, items]) => (
                  <div key={group}>
                    <p className="bg-[#faf7f0] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6b7488]">{group}</p>
                    {items.map((r) => (
                      <div key={r.code} className="flex items-center justify-between border-t border-[#1f2a44]/5 px-3 py-1.5 text-sm">
                        <span className="flex items-center gap-2"><span className="font-mono text-[10px] text-[#8d97ab]">{r.code}</span><span className="font-medium text-[#1f2a44]">{r.name}</span></span>
                        <span className="tabular-nums font-semibold text-[#1f2a44]">{formatRp(r.amount)}</span>
                      </div>
                    ))}
                  </div>
                ))}
                {bs.priorProfit !== 0 && (
                  <div className="flex items-center justify-between border-t border-[#1f2a44]/5 px-3 py-1.5 text-sm">
                    <span className="font-medium text-[#1f2a44]">Laba ditahan periode lalu</span>
                    <span className="tabular-nums font-semibold text-[#1f2a44]">{formatRp(bs.priorProfit)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-[#1f2a44]/5 px-3 py-1.5 text-sm">
                  <span className="font-medium text-[#1f2a44]">Laba (rugi) periode berjalan</span>
                  <span className="tabular-nums font-semibold text-[#1f2a44]">{formatRp(bs.currentProfit)}</span>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-lg bg-[#2f6b4a] px-3 py-2.5 text-base font-extrabold text-white">
                <span>TOTAL KEWAJIBAN &amp; EKUITAS</span><span className="tabular-nums">{formatRp(bs.totalLiabilitiesAndEquity)}</span>
              </div>
            </div>
          </div>

          <div className={`mt-6 rounded-lg px-4 py-2.5 text-center text-xs font-bold ${Math.abs(diff) < 1 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
            {Math.abs(diff) < 1 ? "✓ Neraca seimbang — Total Aset = Total Kewajiban + Ekuitas" : `⚠ Selisih neraca ${formatRp(diff)} — periksa jurnal atau saldo awal akun.`}
          </div>
        </article>
      </main>
    </>
  );
}
