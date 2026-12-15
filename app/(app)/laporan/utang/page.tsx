import Link from "next/link";
import PageTop from "@/components/PageTop";
import { payableSummary } from "@/lib/accounting";
import { getCompany } from "@/lib/queries";
import { formatRp, formatDate, formatDateShort, docStatusLabel } from "@/lib/format";
import { StatCard } from "@/components/ui";

export const metadata = { title: "Utang Usaha" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const rows = await payableSummary();
  const company = await getCompany();
  const total = rows.reduce((s, r) => s + r.outstanding, 0);
  const overdue = rows.filter((r) => r.overdue_days > 0);
  const today = new Date();

  return (
    <>
      <PageTop title="Utang Usaha" subtitle="Accounts Payable — faktur pembelian yang belum dibayar" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <div className="grid gap-3.5 print:hidden sm:grid-cols-3">
          <StatCard label="Total utang" value={formatRp(total, { compact: true })} hint={`${rows.length} faktur pembelian`} tone="navy" />
          <StatCard label="Lewat jatuh tempo" value={formatRp(overdue.reduce((s, r) => s + r.outstanding, 0), { compact: true })} hint={`${overdue.length} faktur`} tone="brand" />
          <StatCard label="Akan jatuh tempo" value={formatRp(rows.filter((r) => r.overdue_days <= 0).reduce((s, r) => s + r.outstanding, 0), { compact: true })} tone="gold" />
        </div>

        <article className="sheet mx-auto max-w-[1000px] !min-h-0">
          <header className="mb-5 flex items-end justify-between border-b-2 border-[#1f2a44] pb-4">
            <div>
              <h1 className="text-xl font-extrabold tracking-wide text-[#1f2a44]">{company.name}</h1>
              <p className="mt-0.5 text-[13px] font-bold uppercase tracking-[0.25em] text-[#a63d28]">Laporan Utang Usaha</p>
            </div>
            <p className="text-xs text-[#5b6478]">Per {formatDate(today.toISOString().slice(0, 10))}</p>
          </header>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-[#1f2a44]/25 text-left text-[11px] uppercase tracking-wider text-[#6b7488]">
                <th className="pb-2">No. Faktur</th>
                <th className="pb-2">Vendor</th>
                <th className="pb-2">Jatuh Tempo</th>
                <th className="pb-2 text-right">Total</th>
                <th className="pb-2 text-right">Dibayar</th>
                <th className="pb-2 text-right">Sisa</th>
                <th className="pb-2 text-center">Umur</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2a44]/5">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/pembelian/${r.id}`} className="font-bold text-[#1f2a44] hover:text-[#a63d28]">{r.doc_no}</Link></td>
                  <td className="max-w-[190px] truncate">{r.contact_name}</td>
                  <td className="whitespace-nowrap text-xs">{formatDateShort(r.due_date)}</td>
                  <td className="num text-xs">{formatRp(r.total)}</td>
                  <td className="num text-xs text-[#5b6478]">{formatRp(r.paid)}</td>
                  <td className="num font-bold">{formatRp(r.outstanding)}</td>
                  <td className={`text-center text-xs font-bold ${r.overdue_days > 0 ? "text-rose-600" : "text-emerald-700"}`}>{r.overdue_days > 0 ? `${r.overdue_days} hr` : "—"}</td>
                  <td><span className="text-[11px] font-semibold">{docStatusLabel(r.status)}</span></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} className="py-6 text-center text-xs italic text-[#8d97ab]">Tidak ada utang usaha yang belum dibayar.</td></tr>}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#1f2a44] bg-[#1f2a44] text-white">
                <td colSpan={3} className="!py-2 text-xs font-extrabold uppercase tracking-[0.16em]">Total Utang Usaha</td>
                <td className="num !py-2 font-extrabold">{formatRp(rows.reduce((s, r) => s + r.total, 0))}</td>
                <td className="num !py-2 font-extrabold">{formatRp(rows.reduce((s, r) => s + r.paid, 0))}</td>
                <td className="num !py-2 font-extrabold">{formatRp(total)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </article>
      </main>
    </>
  );
}
