import { notFound } from "next/navigation";
import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadDocPage } from "@/lib/docPage";

export const metadata = { title: "Detail Pesanan Pembelian" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadDocPage(Number(id));
  if (!data || data.doc.kind !== "po") notFound();
  return (
    <>
      <PageTop title={`Pesanan Pembelian ${data.doc.doc_no}`} subtitle={data.doc.contact_name ? `Kepada ${data.doc.contact_name}` : "Detail pesanan pembelian"} />
      <DocWorkspace kind="po" doc={data.doc as never} brands={data.brands} company={data.company} contacts={data.contacts} products={data.products} accounts={data.accounts} payments={data.payments} slots={data.slots} packages={data.packages} />
    </>
  );
}
