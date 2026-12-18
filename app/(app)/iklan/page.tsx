import PageTop from "@/components/PageTop";
import { PageHeader, StatCard } from "@/components/ui";
import IklanManager from "@/components/IklanManager";
import { all } from "@/lib/db";
import { listContacts } from "@/lib/queries";
import { formatRp } from "@/lib/format";
import type { AdSlotRow, PackageRow, AdDealRow, LedgerRow, PosterAdRow } from "@/lib/types";
import { LayoutTemplate, Handshake, TrendingUp, Package } from "lucide-react";

export const metadata = { title: "Media & Slot Iklan" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const sp = await searchParams;
  const tab = (["slot", "paket", "momen", "deal", "media", "poster"].includes(sp.tab || "") ? sp.tab : "slot") as "slot" | "paket" | "momen" | "deal" | "media" | "poster";
  const slots = await all<AdSlotRow>("SELECT * FROM ad_slots ORDER BY brand, sort, id");
  const packages = await all<PackageRow>("SELECT * FROM packages ORDER BY brand, sort, id");
  const deals = await all<AdDealRow>("SELECT d.*, COALESCE(c.name, '') AS contact_name FROM ad_deals d LEFT JOIN contacts c ON c.id = d.contact_id ORDER BY d.start_date DESC, d.id DESC");
  const ledgers = await all<LedgerRow>("SELECT * FROM ledgers ORDER BY brand, id");
  const posters = await all<PosterAdRow>("SELECT * FROM poster_ads ORDER BY brand, sort, id");
  const contacts = await listContacts();
  const running = deals.filter((d) => d.status === "berjalan");
  const pipeline = deals.filter((d) => d.status === "terkirim" || d.status === "draft");

  return (
    <>
      <PageTop title="Media & Slot Iklan" subtitle="Kelola slot iklan, paket kemitraan, kerja sama, dan data sirkulasi kedua media" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Media & Slot Iklan" desc="Semua data di sini langsung dipakai pada peta penempatan slot dan tabel tarif di proposal penawaran." />
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Slot iklan aktif" value={`${slots.filter((s) => s.active).length} slot`} hint="Bestari Kids + Swara Bestari" tone="navy" icon={<LayoutTemplate className="h-4 w-4" />} />
          <StatCard label="Paket kemitraan" value={`${packages.filter((p) => p.active).length} paket`} hint={`Potensi ${formatRp(packages.filter((p) => p.active).reduce((s, p) => s + p.price, 0), { compact: true })}`} tone="gold" icon={<Package className="h-4 w-4" />} />
          <StatCard label="Kerja sama berjalan" value={formatRp(running.reduce((s, d) => s + d.value, 0), { compact: true })} hint={`${running.length} deal aktif`} tone="green" icon={<Handshake className="h-4 w-4" />} />
          <StatCard label="Pipeline penawaran" value={formatRp(pipeline.reduce((s, d) => s + d.value, 0), { compact: true })} hint={`${pipeline.length} deal potensial`} tone="brand" icon={<TrendingUp className="h-4 w-4" />} />
        </div>
        <IklanManager initialTab={tab} slots={slots} packages={packages} deals={deals} ledgers={ledgers} contacts={contacts} posters={posters} />
      </main>
    </>
  );
}
