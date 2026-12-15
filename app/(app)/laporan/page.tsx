import Link from "next/link";
import PageTop from "@/components/PageTop";
import { StatCard } from "@/components/ui";
import { profitLoss, balanceSheet, cashFlow, receivableSummary, payableSummary, trialBalance } from "@/lib/accounting";
import { formatRp } from "@/lib/format";
import { currentMonth, monthPeriod } from "@/lib/dates";
import { FileBarChart, Scale, HandCoins, ScrollText, ReceiptText, ShoppingCart, PieChart, ArrowUpRight, Wallet, Landmark, TrendingUp } from "lucide-react";

export const metadata = { title: "Laporan Keuangan" };
export const dynamic = "force-dynamic";

const REPORTS = [
  { href: "/laporan/laba-rugi", title: "Laporan Laba Rugi", desc: "Pendapatan, HPP, beban operasional, dan laba bersih periode.", icon: FileBarChart, tone: "from-[#2f6b4a] to-[#3f8a61] text-[#f2fbf5]" },
  { href: "/laporan/neraca", title: "Neraca (Balance Sheet)", desc: "Posisi aset, kewajiban, dan ekuitas pada tanggal tertentu.", icon: Scale, tone: "from-[#1f2a44] to-[#2a3858] text-[#fbf8f1]" },
  { href: "/laporan/arus-kas", title: "Laporan Arus Kas", desc: "Mutasi kas dari aktivitas operasi, investasi, dan pendanaan.", icon: HandCoins, tone: "from-[#b08736] to-[#d0af62] text-[#2a1f0a]" },
  { href: "/laporan/neraca-saldo", title: "Neraca Saldo (Trial Balance)", desc: "Saldo debit dan kredit seluruh akun — bukti keseimbangan pembukuan.", icon: ScrollText, tone: "from-[#2f6690] to-[#4b86b4] text-[#f2f8fd]" },
  { href: "/laporan/buku-besar", title: "Buku Besar (General Ledger)", desc: "Mutasi rinci per akun dengan saldo berjalan.", icon: PieChart, tone: "from-[#a63d28] to-[#c66b4f] text-[#fff6ef]" },
  { href: "/laporan/piutang", title: "Piutang Usaha", desc: "Daftar invoice belum lunas beserta umur piutang.", icon: ReceiptText, tone: "from-[#7a4b9a] to-[#9d6fbc] text-[#fbf5ff]" },
  { href: "/laporan/utang", title: "Utang Usaha", desc: "Faktur pembelian yang belum dibayar dan jadwal jatuh temponya.", icon: ShoppingCart, tone: "from-[#9a4b3a] to-[#bf6a55] text-[#fff6ef]" },
  { href: "/keuangan/aset", title: "Laporan Aset Tetap", desc: "Daftar aset, penyusutan, dan nilai buku berjalan.", icon: Landmark, tone: "from-[#4b5670] to-[#6b7a99] text-[#f6f8fc]" },
];

export default async function Page() {
  const today = new Date().toISOString().slice(0, 10);
  const ym = currentMonth();
  const { from, to } = monthPeriod(ym);
  const pl = await profitLoss(from, to);
  const ytd = await profitLoss(`${ym.slice(0, 4)}-01-01`, today);
  const bs = await balanceSheet(today);
  const cf = await cashFlow(from, to);
  const ar = await receivableSummary();
  const ap = await payableSummary();
  const tb = await trialBalance(today);
  const totalAr = ar.reduce((s, r) => s + r.outstanding, 0);
  const totalAp = ap.reduce((s, r) => s + r.outstanding, 0);

  return (
    <>
      <PageTop title="Laporan Keuangan" subtitle="Laporan laba rugi, neraca, arus kas, buku besar, piutang, dan utang" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Laba bersih bulan ini" value={formatRp(pl.netProfit, { compact: true })} hint={`Pendapatan ${formatRp(pl.totalRevenue, { compact: true })}`} tone={pl.netProfit >= 0 ? "green" : "rose"} icon={<TrendingUp className="h-4 w-4" />} href="/laporan/laba-rugi" />
          <StatCard label="Laba tahun berjalan" value={formatRp(ytd.netProfit, { compact: true })} hint={`s.d. ${today}`} tone="navy" icon={<FileBarChart className="h-4 w-4" />} href="/laporan/laba-rugi" />
          <StatCard label="Total aset" value={formatRp(bs.totalAssets, { compact: true })} hint={`vs kewajiban + ekuitas ${formatRp(bs.totalLiabilitiesAndEquity, { compact: true })}`} tone="gold" icon={<Scale className="h-4 w-4" />} href="/laporan/neraca" />
          <StatCard label="Kas akhir periode" value={formatRp(cf.closing, { compact: true })} hint={`Arus bersih ${formatRp(cf.totalOperating + cf.totalInvesting + cf.totalFinancing, { compact: true })}`} tone="sky" icon={<Wallet className="h-5 w-5" />} href="/laporan/arus-kas" />
        </div>

        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-4">
          {REPORTS.map((r) => {
            const Icon = r.icon;
            return (
              <Link key={r.href} href={r.href} className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br p-4 transition hover:-translate-y-0.5 ${r.tone}`}>
                <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
                <div className="relative flex items-start justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><Icon className="h-5 w-5" /></span>
                  <ArrowUpRight className="h-4 w-4 opacity-60 transition group-hover:opacity-100" />
                </div>
                <p className="relative mt-4 text-[15px] font-extrabold leading-tight">{r.title}</p>
                <p className="relative mt-1 text-xs leading-snug opacity-80">{r.desc}</p>
              </Link>
            );
          })}
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <div className="card p-5">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#6b7488]">Piutang usaha</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1f2a44]">{formatRp(totalAr)}</p>
            <p className="mt-1 text-xs text-[#6b7488]">{ar.length} invoice belum lunas</p>
            <Link href="/laporan/piutang" className="btn btn-outline btn-sm mt-3">Lihat rincian</Link>
          </div>
          <div className="card p-5">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#6b7488]">Utang usaha</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1f2a44]">{formatRp(totalAp)}</p>
            <p className="mt-1 text-xs text-[#6b7488]">{ap.length} faktur pembelian belum dibayar</p>
            <Link href="/laporan/utang" className="btn btn-outline btn-sm mt-3">Lihat rincian</Link>
          </div>
          <div className="card p-5">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#6b7488]">Keseimbangan neraca saldo</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1f2a44]">{Math.abs(tb.totalDebit - tb.totalCredit) < 1 ? "Seimbang ✓" : "Perlu diperiksa"}</p>
            <p className="mt-1 text-xs text-[#6b7488]">Debit {formatRp(tb.totalDebit)} · Kredit {formatRp(tb.totalCredit)}</p>
            <Link href="/laporan/neraca-saldo" className="btn btn-outline btn-sm mt-3">Buka neraca saldo</Link>
          </div>
        </div>
      </main>
    </>
  );
}
