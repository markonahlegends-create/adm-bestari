import PageTop from "@/components/PageTop";
import ReportPeriod from "@/components/ReportPeriod";
import { cashFlow, cashAccountsBalances } from "@/lib/accounting";
import { getCompany } from "@/lib/queries";
import { formatRp, formatDate } from "@/lib/format";
import { monthPeriod, currentMonth } from "@/lib/dates";
import { StatCard } from "@/components/ui";

export const metadata = { title: "Laporan Arus Kas" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ ym?: string }> }) {
  const sp = await searchParams;
  const ym = sp.ym || currentMonth();
  const { from, to } = monthPeriod(ym);
  const cf = await cashFlow(from, to);
  const company = await getCompany();
  const accounts = await cashAccountsBalances(to);
  const net = cf.totalOperating + cf.totalInvesting + cf.totalFinancing;

  const Block = ({ title, rows, total, tone }: { title: string; rows: { label: string; amount: number }[]; total: number; tone: string }) => (
    <div className="mb-5">
      <div className={`rounded-t-lg px-3 py-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-white ${tone}`}>{title}</div>
      <div className="rounded-b-lg border border-t-0 border-[#1f2a44]/12">
        {rows.length === 0 ? (
          <p className="px-3 py-3 text-center text-xs italic text-[#5f6a7d]">Tidak ada mutasi.</p>
        ) : (
          rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between border-t border-[#1f2a44]/5 px-3 py-1.5 text-sm first:border-t-0">
              <span className="text-[#1f2a44]">{r.label}</span>
              <span className={`tabular-nums font-semibold ${r.amount < 0 ? "text-rose-600" : "text-[#1f2a44]"}`}>{formatRp(r.amount)}</span>
            </div>
          ))
        )}
        <div className="flex items-center justify-between border-t border-[#1f2a44]/12 bg-[#faf7f0] px-3 py-1.5 text-sm font-extrabold text-[#1f2a44]">
          <span>Arus kas bersih — {title.toLowerCase()}</span><span className="tabular-nums">{formatRp(total)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <PageTop title="Laporan Arus Kas" subtitle="Cash Flow — aktivitas operasi, investasi, dan pendanaan" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <ReportPeriod path="/laporan/arus-kas" fields={[{ name: "ym", label: "Periode bulan", type: "month", value: ym }]} />

        <div className="grid gap-3.5 print:hidden sm:grid-cols-4">
          <StatCard label="Kas awal periode" value={formatRp(cf.opening, { compact: true })} tone="navy" />
          <StatCard label="Arus bersih" value={formatRp(net, { compact: true })} tone={net >= 0 ? "green" : "rose"} />
          <StatCard label="Kas akhir periode" value={formatRp(cf.closing, { compact: true })} tone="gold" />
          <StatCard label="Saldo per akun" value={String(accounts.length)} hint={accounts.map((a) => a.name.split(" ")[0]).join(", ")} tone="sky" />
        </div>

        <article className="sheet mx-auto max-w-[900px] !min-h-0">
          <header className="mb-6 border-b-2 border-[#1f2a44] pb-4 text-center">
            <h1 className="text-xl font-extrabold tracking-wide text-[#1f2a44]">{company.name}</h1>
            <p className="mt-0.5 text-[13px] font-bold uppercase tracking-[0.25em] text-[#a63d28]">Laporan Arus Kas</p>
            <p className="mt-1 text-xs text-[#5b6478]">Untuk periode {formatDate(from)} – {formatDate(to)} (metode langsung)</p>
          </header>

          <Block title="Aktivitas Operasi" rows={cf.operating} total={cf.totalOperating} tone="bg-[#1f2a44]" />
          <Block title="Aktivitas Investasi" rows={cf.investing} total={cf.totalInvesting} tone="bg-[#2f6690]" />
          <Block title="Aktivitas Pendanaan" rows={cf.financing} total={cf.totalFinancing} tone="bg-[#7a4b9a]" />

          <div className="overflow-hidden rounded-xl border border-[#1f2a44]/15 text-sm">
            <div className="flex items-center justify-between bg-[#faf7f0] px-3 py-2"><span className="font-semibold text-[#5b6478]">Kas & setara kas awal periode</span><span className="tabular-nums font-semibold">{formatRp(cf.opening)}</span></div>
            <div className="flex items-center justify-between border-t border-[#1f2a44]/8 px-3 py-2"><span className="font-semibold text-[#5b6478]">Kenaikan (penurunan) kas bersih</span><span className={`tabular-nums font-semibold ${net < 0 ? "text-rose-600" : "text-emerald-700"}`}>{formatRp(net)}</span></div>
            <div className="flex items-center justify-between border-t-2 border-[#1f2a44]/20 bg-[#2f6b4a] px-3 py-2.5 text-base font-extrabold text-white"><span>KAS & SETARA KAS AKHIR PERIODE</span><span className="tabular-nums">{formatRp(cf.closing)}</span></div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            {accounts.map((a) => (
              <div key={a.code} className="rounded-lg border border-[#1f2a44]/10 bg-white px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5f6a7d]">{a.name}</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#1f2a44]">{formatRp(a.balance)}</p>
              </div>
            ))}
          </div>
        </article>
      </main>
    </>
  );
}
