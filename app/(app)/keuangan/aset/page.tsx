import PageTop from "@/components/PageTop";
import { PageHeader, StatCard, EmptyState } from "@/components/ui";
import AssetManager from "@/components/AssetManager";
import { all } from "@/lib/db";
import { formatRp } from "@/lib/format";
import { monthlyDepreciation } from "@/lib/accounting";
import { listAccounts } from "@/lib/queries";
import { Landmark, TrendingDown, Wallet } from "lucide-react";

export const metadata = { title: "Aset Tetap" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const assets = await all<{ id: number; name: string; category: string; purchase_date: string; cost: number; salvage: number; life_months: number; account_code: string; notes: string; dep_months: number; active: number }>(
    "SELECT * FROM assets ORDER BY purchase_date DESC, id DESC"
  );
  const rows = assets.map((a) => {
    const perMonth = monthlyDepreciation(a);
    const accum = perMonth * Math.min(a.dep_months, a.life_months);
    return { ...a, per_month: perMonth, accumulated: accum, book_value: Math.max(a.salvage, a.cost - accum), remaining_months: Math.max(0, a.life_months - a.dep_months) };
  });
  const totalCost = rows.reduce((s, r) => s + r.cost, 0);
  const totalBook = rows.reduce((s, r) => s + r.book_value, 0);
  const totalAccum = rows.reduce((s, r) => s + r.accumulated, 0);
  const accounts = (await listAccounts()).filter((a) => a.type === "aset" && !a.is_cash);

  return (
    <>
      <PageTop title="Aset Tetap" subtitle="Kartu aset, penyusutan garis lurus otomatis, dan nilai buku" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Aset Tetap" desc="Catat perolehan aset (kamera, laptop, perabot) dan jalankan penyusutan bulanan — jurnal beban penyusutan dan akumulasi dibuat otomatis." />
        <div className="grid gap-3.5 sm:grid-cols-3">
          <StatCard label="Harga perolehan" value={formatRp(totalCost, { compact: true })} hint={`${rows.length} aset terdaftar`} tone="navy" icon={<Landmark className="h-4 w-4" />} />
          <StatCard label="Akumulasi penyusutan" value={formatRp(totalAccum, { compact: true })} tone="brand" icon={<TrendingDown className="h-4 w-4" />} />
          <StatCard label="Nilai buku" value={formatRp(totalBook, { compact: true })} tone="gold" icon={<Wallet className="h-4 w-4" />} />
        </div>
        {rows.length === 0 ? <EmptyState title="Belum ada aset tetap" desc="Tambahkan aset pertama Anda melalui tombol di atas." /> : <AssetManager assets={rows as never} accounts={accounts} />}
      </main>
    </>
  );
}
