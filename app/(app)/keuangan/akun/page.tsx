import PageTop from "@/components/PageTop";
import { PageHeader, StatCard } from "@/components/ui";
import CoaManager from "@/components/CoaManager";
import { listAccounts } from "@/lib/queries";
import { accountBalances } from "@/lib/accounting";
import { formatRp } from "@/lib/format";
import { ACCOUNT_TYPE_LABEL } from "@/lib/coa";

export const metadata = { title: "Bagan Akun (COA)" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const accounts = await listAccounts(false);
  const today = new Date().toISOString().slice(0, 10);
  const balances = await accountBalances(today);
  const rows = accounts.map((a) => ({
    ...a,
    balance: Math.round(((a.normal === "debit" ? balances.get(a.code) ?? 0 : -(balances.get(a.code) ?? 0)) + Number.EPSILON) * 100) / 100,
  }));
  const totals = { aset: 0, kewajiban: 0, ekuitas: 0, pendapatan: 0, beban: 0 };
  for (const r of rows) totals[r.type as keyof typeof totals] += r.balance;

  return (
    <>
      <PageTop title="Bagan Akun (COA)" subtitle="Chart of Accounts standar akuntansi — dapat ditambah dan diubah" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Bagan Akun" desc="Struktur akun 5 digit mengikuti praktik umum aplikasi akuntansi. Akun sistem tidak dapat dihapus." />
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
          {Object.entries(totals).map(([k, v]) => (
            <StatCard key={k} label={ACCOUNT_TYPE_LABEL[k]} value={formatRp(v, { compact: true })} tone={k === "pendapatan" ? "green" : k === "beban" ? "rose" : k === "aset" ? "navy" : k === "kewajiban" ? "brand" : "gold"} hint="Saldo berjalan hari ini" />
          ))}
        </div>
        <CoaManager accounts={rows as never} />
      </main>
    </>
  );
}
