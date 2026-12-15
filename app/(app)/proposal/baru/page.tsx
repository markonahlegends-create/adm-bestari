import PageTop from "@/components/PageTop";
import ProposalWorkspace from "@/components/ProposalWorkspace";
import { all } from "@/lib/db";
import { getBrands, getCompany, listContacts } from "@/lib/queries";
import type { AdSlotRow, PackageRow } from "@/lib/types";

export const metadata = { title: "Proposal Baru" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ brand?: string }> }) {
  const sp = await searchParams;
  const slots = await all<AdSlotRow>("SELECT * FROM ad_slots WHERE active = 1 ORDER BY brand, sort, id");
  const packages = await all<PackageRow>("SELECT * FROM packages WHERE active = 1 ORDER BY brand, sort, id");
  const ledgers = await all<{ brand: string; name: string; publisher: string; frequency: string; circulation: number; readers: number; audience_note: string }>("SELECT * FROM ledgers WHERE active = 1 ORDER BY brand, id");
  const ledgerMap: Record<string, (typeof ledgers)[number] | null> = {};
  for (const l of ledgers) if (!ledgerMap[l.brand]) ledgerMap[l.brand] = l;
  return (
    <>
      <PageTop title="Proposal Baru" subtitle="Susun proposal penawaran dengan peta slot iklan" />
      <ProposalWorkspace
        isNew
        doc={{ id: 0, doc_no: "", brand: sp.brand === "swara-bestari" ? "swara-bestari" : "bestari-kids", doc_date: new Date().toISOString().slice(0, 10), status: "draft", contact_id: null, title: "Proposal Kerja Sama & Penempatan Iklan", meta: {} }}
        brands={await getBrands()}
        company={await getCompany()}
        contacts={await listContacts()}
        slots={slots}
        packages={packages}
        ledgers={ledgerMap}
      />
    </>
  );
}
