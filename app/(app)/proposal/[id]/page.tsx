import { notFound } from "next/navigation";
import PageTop from "@/components/PageTop";
import ProposalWorkspace from "@/components/ProposalWorkspace";
import { all } from "@/lib/db";
import { getBrands, getCompany, listContacts, getDocument } from "@/lib/queries";
import type { AdSlotRow, PackageRow } from "@/lib/types";

export const metadata = { title: "Detail Proposal" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doc = await getDocument(Number(id));
  if (!doc || doc.kind !== "quote") notFound();
  const slots = await all<AdSlotRow>("SELECT * FROM ad_slots WHERE active = 1 ORDER BY brand, sort, id");
  const packages = await all<PackageRow>("SELECT * FROM packages WHERE active = 1 ORDER BY brand, sort, id");
  const ledgers = await all<{ brand: string; name: string; publisher: string; frequency: string; circulation: number; readers: number; audience_note: string }>("SELECT * FROM ledgers WHERE active = 1 ORDER BY brand, id");
  const ledgerMap: Record<string, (typeof ledgers)[number] | null> = {};
  for (const l of ledgers) if (!ledgerMap[l.brand]) ledgerMap[l.brand] = l;
  const meta = (doc.meta_parsed || {}) as Record<string, unknown>;
  const metaTyped = {
    periode: typeof meta.periode === "string" ? meta.periode : "",
    validity_days: typeof meta.validity_days === "number" ? meta.validity_days : Number(meta.validity_days) || 14,
    payment_terms: typeof meta.payment_terms === "string" ? meta.payment_terms : "",
    catatan: typeof meta.catatan === "string" ? meta.catatan : "",
    package_ids: Array.isArray(meta.package_ids) ? (meta.package_ids as number[]) : [],
    slot_ids: Array.isArray(meta.slot_ids) ? (meta.slot_ids as number[]) : [],
    selected_items: Array.isArray(meta.selected_items) ? (meta.selected_items as never[]) : doc.items_parsed,
  };
  return (
    <>
      <PageTop title={`Proposal ${doc.doc_no}`} subtitle={doc.contact_name ? `Untuk ${doc.contact_name}` : "Detail proposal"} />
      <ProposalWorkspace
        doc={{ id: doc.id, doc_no: doc.doc_no, brand: doc.brand, doc_date: doc.doc_date, status: doc.status, contact_id: doc.contact_id, title: doc.title || "Proposal Kerja Sama & Penempatan Iklan", meta: metaTyped }}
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
