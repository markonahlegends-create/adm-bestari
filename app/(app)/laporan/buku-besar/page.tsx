import PageTop from "@/components/PageTop";
import ReportPeriod from "@/components/ReportPeriod";
import { ledgerForAccount } from "@/lib/accounting";
import { getCompany, listAccounts } from "@/lib/queries";
import { formatRp, formatDate, formatDateShort } from "@/lib/format";
import { monthPeriod, currentMonth } from "@/lib/dates";
import { StatCard } from "@/components/ui";

export const metadata = { title: "Buku Besar" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ ym?: string; akun?: string }> }) {
  const sp = await searchParams;
  const ym = sp.ym || currentMonth();
  const { from, to } = monthPeriod(ym);
  const accounts = await listAccounts();
  const code = sp.akun || accounts[0]?.code || "11010";
  const acct = accounts.find((a) => a.code === code);
  const ledger = await ledgerForAccount(code, from, to);
  const company = await getCompany();
  const totalDebit = ledger.lines.reduce((s, l) => s + Number(l.debit), 0);
  const totalCredit = ledger.lines.reduce((s, l) => s + Number(l.credit), 0);

  return (
    <>
      <PageTop title="Buku Besar" subtitle="General Ledger — mutasi rinci per akun dengan saldo berjalan" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <ReportPeriod
          path="/laporan/buku-besar"
          fields={[
            { name: "ym", label: "Periode", type: "month", value: ym },
            { name: "akun", label: "Akun", type: "select", value: code, options: accounts.map((a) => ({ value: a.code, label: `${a.code} · ${a.name}` })) },
          ]}
        />

        <div className="grid gap-3.5 print:hidden sm:grid-cols-4">
          <StatCard label="Saldo awal" value={formatRp(ledger.opening, { compact: true })} tone="navy" />
          <StatCard label="Total debit" value={formatRp(totalDebit, { compact: true })} tone="green" />
          <StatCard label="Total kredit" value={formatRp(totalCredit, { compact: true })} tone="brand" />
          <StatCard label="Saldo akhir" value={formatRp(ledger.closing, { compact: true })} tone="gold" />
        </div>

        <article className="sheet mx-auto max-w-[980px] !min-h-0">
          <header className="mb-5 border-b-2 border-[#1f2a44] pb-4 text-center">
            <h1 className="text-xl font-extrabold tracking-wide text-[#1f2a44]">{company.name}</h1>
            <p className="mt-0.5 text-[13px] font-bold uppercase tracking-[0.25em] text-[#a63d28]">Buku Besar</p>
            <p className="mt-1 text-xs text-[#5b6478]">Akun {code} · {acct?.name} · {formatDate(from)} – {formatDate(to)}</p>
          </header>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-[#1f2a44]/25 text-left text-[11px] uppercase tracking-wider text-[#5b6478]">
                <th className="w-[86px] pb-2">Tanggal</th>
                <th className="w-[90px] pb-2">No. Jurnal</th>
                <th className="pb-2">Memo / Referensi</th>
                <th className="pb-2 text-right">Debit</th>
                <th className="pb-2 text-right">Kredit</th>
                <th className="pb-2 text-right">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2a44]/5">
              <tr className="bg-[#faf7f0] font-bold"><td colSpan={5}>Saldo awal periode</td><td className="num">{formatRp(ledger.opening)}</td></tr>
              {ledger.lines.length === 0 ? (
                <tr><td colSpan={6} className="py-5 text-center text-xs italic text-[#5f6a7d]">Tidak ada mutasi pada periode ini.</td></tr>
              ) : (
                ledger.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="whitespace-nowrap text-xs">{formatDateShort(l.je_date)}</td>
                    <td className="font-mono text-[11px] font-bold text-[#a63d28]">{l.je_no}</td>
                    <td className="text-xs">
                      <span className="text-[#1f2a44]">{l.memo}</span>
                      {l.ref ? <span className="ml-1 text-[#5f6a7d]">· {l.ref}</span> : null}
                    </td>
                    <td className="num">{Number(l.debit) ? formatRp(l.debit) : "—"}</td>
                    <td className="num">{Number(l.credit) ? formatRp(l.credit) : "—"}</td>
                    <td className={`num font-semibold ${l.balance < 0 ? "text-rose-600" : "text-[#1f2a44]"}`}>{formatRp(l.balance)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#1f2a44] bg-[#1f2a44] text-white">
                <td colSpan={3} className="!py-2 text-xs font-extrabold uppercase tracking-[0.16em]">Mutasi &amp; Saldo Akhir</td>
                <td className="num !py-2 font-extrabold">{formatRp(totalDebit)}</td>
                <td className="num !py-2 font-extrabold">{formatRp(totalCredit)}</td>
                <td className="num !py-2 font-extrabold">{formatRp(ledger.closing)}</td>
              </tr>
            </tfoot>
          </table>
        </article>
      </main>
    </>
  );
}
