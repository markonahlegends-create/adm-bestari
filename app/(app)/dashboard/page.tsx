import Link from "next/link";
import PageTop from "@/components/PageTop";
import { StatCard, SectionCard, EmptyState } from "@/components/ui";
import { BarPairChart, DonutChart } from "@/components/Charts";
import { all, get } from "@/lib/db";
import { formatRp, formatDateShort, docStatusLabel, docStatusClass } from "@/lib/format";
import { profitLoss, cashAccountsBalances, receivableSummary, payableSummary, markOverdueInvoices } from "@/lib/accounting";
import { addMonths, monthStart, currentMonth } from "@/lib/dates";
import { brandLabel } from "@/lib/brands";
import {
  FileText,
  Wallet,
  TrendingUp,
  TrendingDown,
  ReceiptText,
  ShoppingCart,
  Plus,
  ArrowUpRight,
  Banknote,
  Megaphone,
  Mail,
  AlertCircle,
} from "lucide-react";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await markOverdueInvoices();
  const today = new Date().toISOString().slice(0, 10);
  const ym = currentMonth();
  const from = `${ym}-01`;
  const to = today;

  // Ambil semua ringkasan secara paralel — sebelumnya berurutan (10+ query
  // lintas jaringan Supabase) sehingga dashboard lambat dibuka.
  const months: { label: string; a: number; b: number }[] = [];
  const monthLabels = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthKeys = Array.from({ length: 6 }, (_, i) => addMonths(`${ym}-01`, -(5 - i)).slice(0, 7));

  const [pl, plYear, cash, ar, ap, monthlyPl, revByBrand, recentInvoices, recentTrx, activeDeals, letterCountRow, docCounts] = await Promise.all([
    profitLoss(from, to),
    profitLoss(`${ym.slice(0, 4)}-01-01`, to),
    cashAccountsBalances(today),
    receivableSummary(),
    payableSummary(),
    Promise.all(monthKeys.map((m) => profitLoss(`${m}-01`, m === ym ? today : `${m}-31`))),
    all<{ brand: string; total: number }>(
      `SELECT brand, SUM(total) AS total FROM documents WHERE kind = 'invoice' AND doc_date >= ? GROUP BY brand`,
      `${ym.slice(0, 4)}-01-01`
    ),
    all<{ id: number; doc_no: string; doc_date: string; brand: string; contact_name: string; total: number; status: string; due_date: string }>(
      `SELECT d.id, d.doc_no, d.doc_date, d.brand, COALESCE(c.name,'Umum') AS contact_name, d.total, d.status, d.due_date
         FROM documents d LEFT JOIN contacts c ON c.id = d.contact_id
        WHERE d.kind = 'invoice' ORDER BY d.id DESC LIMIT 6`
    ),
    all<{ id: number; kind: string; trx_no: string; trx_date: string; brand: string; description: string; amount: number; category: string }>(
      `SELECT t.id, t.kind, t.trx_no, t.trx_date, t.brand, t.description, t.amount, COALESCE(a.name, t.category) AS category
         FROM transactions t LEFT JOIN accounts a ON a.code = t.category ORDER BY t.trx_date DESC, t.id DESC LIMIT 6`
    ),
    all<{ id: number; title: string; brand: string; value: number; status: string; end_date: string; contact_name: string }>(
      `SELECT d.id, d.title, d.brand, d.value, d.status, d.end_date, COALESCE(c.name,'Umum') AS contact_name
         FROM ad_deals d LEFT JOIN contacts c ON c.id = d.contact_id ORDER BY d.id DESC LIMIT 4`
    ),
    get<{ c: number }>("SELECT COUNT(*) AS c FROM letters"),
    all<{ kind: string; c: number }>("SELECT kind, COUNT(*) AS c FROM documents GROUP BY kind"),
  ]);
  const totalCash = cash.reduce((s, c) => s + c.balance, 0);
  const totalAr = ar.reduce((s, r) => s + r.outstanding, 0);
  const totalAp = ap.reduce((s, r) => s + r.outstanding, 0);

  // Grafik 6 bulan
  monthKeys.forEach((m, i) => {
    const p = monthlyPl[i];
    months.push({ label: monthLabels[Number(m.slice(5, 7)) - 1], a: p.totalRevenue, b: p.totalRevenue > 0 ? p.totalOpex + p.totalCogs : 0 });
  });

  // Komposisi pendapatan per brand
  const revTotal = revByBrand.reduce((s, r) => s + Number(r.total), 0) || 1;
  const letterCount = letterCountRow?.c ?? 0;

  const margin = pl.totalRevenue > 0 ? Math.round((pl.netProfit / pl.totalRevenue) * 100) : 0;

  return (
    <>
      <PageTop title="Dashboard" subtitle="Ringkasan keuangan, penjualan, dan administrasi Bestari Media Group" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        {/* Kartu utama */}
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Pendapatan bulan ini"
            value={formatRp(pl.totalRevenue, { compact: true })}
            hint={`${formatDateShort(from)} – ${formatDateShort(to)} · margin ${margin}%`}
            tone="green"
            icon={<TrendingUp className="h-4.5 w-4.5" />}
            href="/laporan/laba-rugi"
          />
          <StatCard
            label="Laba bersih bulan ini"
            value={formatRp(pl.netProfit, { compact: true })}
            hint={`Beban usaha ${formatRp(pl.totalOpex, { compact: true })} · HPP ${formatRp(pl.totalCogs, { compact: true })}`}
            tone={pl.netProfit >= 0 ? "navy" : "rose"}
            icon={<TrendingDown className="h-4.5 w-4.5" />}
            href="/laporan/laba-rugi"
          />
          <StatCard
            label="Saldo kas & bank"
            value={formatRp(totalCash, { compact: true })}
            hint={cash.map((c) => c.name.replace("QRIS / ", "")).slice(0, 2).join(" · ") + (cash.length > 2 ? ` +${cash.length - 2}` : "")}
            tone="gold"
            icon={<Banknote className="h-4.5 w-4.5" />}
            href="/keuangan/transaksi"
          />
          <StatCard
            label="Piutang & utang"
            value={`${formatRp(totalAr, { compact: true })}`}
            hint={`Utang usaha ${formatRp(totalAp, { compact: true })} · ${ar.length} invoice terbuka`}
            tone="brand"
            icon={<ReceiptText className="h-4.5 w-4.5" />}
            href="/laporan/piutang"
          />
        </div>

        {/* Grafik + komposisi */}
        <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
          <SectionCard
            title="Pendapatan vs Beban — 6 bulan terakhir"
            desc={`Laba tahun berjalan ${formatRp(plYear.netProfit)}`}
            actions={
              <Link href="/laporan/laba-rugi" className="btn btn-ghost btn-sm">
                Lihat laba rugi <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
          >
            <div className="p-4">
              <BarPairChart data={months} />
            </div>
          </SectionCard>

          <SectionCard title="Pendapatan per brand" desc="Akumulasi invoice tahun berjalan">
            <div className="p-5">
              <DonutChart
                slices={[
                  { label: "Bestari Kids", value: revByBrand.filter((r) => r.brand === "bestari-kids").reduce((s, r) => s + Number(r.total), 0), color: "#a63d28" },
                  { label: "Swara Bestari", value: revByBrand.filter((r) => r.brand === "swara-bestari").reduce((s, r) => s + Number(r.total), 0), color: "#b08736" },
                  { label: "Umum", value: revByBrand.filter((r) => !["bestari-kids", "swara-bestari"].includes(r.brand)).reduce((s, r) => s + Number(r.total), 0), color: "#2f6690" },
                ]}
                centerLabel={formatRp(revTotal, { compact: true }).replace("Rp ", "")}
                centerSub="Total invoice"
              />
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-[#faf7f0] p-2.5">
                  <p className="font-bold text-[#1f2a44]">{docCounts.find((d) => d.kind === "invoice")?.c ?? 0} invoice</p>
                  <p className="text-[#5b6478]">total diterbitkan</p>
                </div>
                <div className="rounded-lg bg-[#faf7f0] p-2.5">
                  <p className="font-bold text-[#1f2a44]">{letterCount} surat</p>
                  <p className="text-[#5b6478]">arsip surat-menyurat</p>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Baris berikutnya */}
        <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <SectionCard
            title="Invoice terbaru"
            actions={
              <>
                <Link href="/invoice" className="btn btn-ghost btn-sm">Semua</Link>
                <Link href="/invoice/baru" className="btn btn-brand btn-sm">
                  <Plus className="h-3.5 w-3.5" /> Invoice
                </Link>
              </>
            }
          >
            {recentInvoices.length === 0 ? (
              <div className="p-5"><EmptyState title="Belum ada invoice" /></div>
            ) : (
              <div className="table-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>No. Invoice</th>
                      <th>Pelanggan</th>
                      <th>Brand</th>
                      <th className="num">Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td>
                          <Link href={`/invoice/${inv.id}`} className="font-bold text-[#1f2a44] hover:text-[#a63d28]">
                            {inv.doc_no}
                          </Link>
                          <div className="text-[11px] text-[#5f6a7d]">{formatDateShort(inv.doc_date)}</div>
                        </td>
                        <td className="max-w-[170px] truncate">{inv.contact_name}</td>
                        <td className="text-xs font-semibold text-[#5b6478]">{brandLabel(inv.brand)}</td>
                        <td className="num font-semibold">{formatRp(inv.total)}</td>
                        <td>
                          <span className={`badge ${docStatusClass(inv.status)}`}>{docStatusLabel(inv.status)}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <div className="space-y-4">
            <SectionCard title="Kas & bank" desc="Saldo per hari ini">
              <div className="divide-y divide-[#1f2a44]/6">
                {cash.map((c) => (
                  <div key={c.code} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-bold text-[#1f2a44]">{c.name}</p>
                      <p className="text-[11px] text-[#5f6a7d]">Akun {c.code}</p>
                    </div>
                    <p className={`text-sm font-extrabold ${c.balance < 0 ? "text-rose-600" : "text-[#1f2a44]"}`}>{formatRp(c.balance)}</p>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard
              title="Jatuh tempo & tagihan"
              desc={`${ar.length} invoice belum lunas`}
              actions={<Link href="/laporan/piutang" className="btn btn-ghost btn-sm">Detail</Link>}
            >
              {ar.length === 0 ? (
                <div className="p-5"><EmptyState title="Tidak ada piutang terbuka" desc="Semua invoice telah dibayar lunas." /></div>
              ) : (
                <ul className="divide-y divide-[#1f2a44]/6">
                  {ar.slice(0, 4).map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                      <div className="min-w-0">
                        <Link href={`/invoice/${r.id}`} className="block truncate text-sm font-bold text-[#1f2a44] hover:text-[#a63d28]">
                          {r.doc_no} · {r.contact_name}
                        </Link>
                        <p className="text-[11px] text-[#5f6a7d]">
                          Jatuh tempo {formatDateShort(r.due_date)}
                          {r.overdue_days > 0 && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 font-bold text-rose-600">
                              <AlertCircle className="h-3 w-3" /> {r.overdue_days} hari
                            </span>
                          )}
                        </p>
                      </div>
                      <p className="text-sm font-extrabold text-[#a63d28]">{formatRp(r.outstanding)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </div>

        {/* Transaksi & deal */}
        <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <SectionCard
            title="Transaksi kas terbaru"
            actions={<Link href="/keuangan/transaksi" className="btn btn-ghost btn-sm">Semua transaksi</Link>}
          >
            {recentTrx.length === 0 ? (
              <div className="p-5"><EmptyState title="Belum ada transaksi" /></div>
            ) : (
              <div className="divide-y divide-[#1f2a44]/6">
                {recentTrx.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${t.kind === "income" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>
                        {t.kind === "income" ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1f2a44]">{t.description || t.category}</p>
                        <p className="text-[11px] text-[#5f6a7d]">{formatDateShort(t.trx_date)} · {t.category} · {brandLabel(t.brand)}</p>
                      </div>
                    </div>
                    <p className={`text-sm font-extrabold ${t.kind === "income" ? "text-emerald-700" : "text-rose-600"}`}>
                      {t.kind === "income" ? "+" : "−"} {formatRp(t.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <div className="space-y-4">
            <SectionCard title="Kerja sama iklan berjalan" actions={<Link href="/iklan" className="btn btn-ghost btn-sm">Kelola</Link>}>
              {activeDeals.length === 0 ? (
                <div className="p-5"><EmptyState title="Belum ada kerja sama" /></div>
              ) : (
                <ul className="divide-y divide-[#1f2a44]/6">
                  {activeDeals.map((d) => (
                    <li key={d.id} className="px-5 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[#1f2a44]">{d.title}</p>
                        <span className="text-sm font-extrabold text-[#7d5c22]">{formatRp(d.value, { compact: true })}</span>
                      </div>
                      <p className="text-[11px] text-[#5f6a7d]">
                        {brandLabel(d.brand)} · {d.contact_name} · s.d. {formatDateShort(d.end_date)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard title="Akses cepat">
              <div className="grid grid-cols-2 gap-2 p-4">
                {[
                  { href: "/invoice/baru", label: "Invoice baru", icon: FileText },
                  { href: "/keuangan/transaksi/baru", label: "Catat transaksi", icon: Wallet },
                  { href: "/surat/baru", label: "Buat surat", icon: Mail },
                  { href: "/proposal/baru", label: "Proposal iklan", icon: Megaphone },
                  { href: "/pembelian/baru", label: "Faktur pembelian", icon: ShoppingCart },
                  { href: "/kuitansi/baru", label: "Kuitansi", icon: ReceiptText },
                ].map((q) => {
                  const Icon = q.icon;
                  return (
                    <Link key={q.href} href={q.href} className="flex items-center gap-2 rounded-lg border border-[#1f2a44]/10 bg-white px-3 py-2.5 text-[12.5px] font-bold text-[#1f2a44] transition hover:border-[#e3a72f] hover:bg-[#fffaf0]">
                      <Icon className="h-4 w-4 text-[#a63d28]" /> {q.label}
                    </Link>
                  );
                })}
              </div>
            </SectionCard>
          </div>
        </div>
      </main>
    </>
  );
}
