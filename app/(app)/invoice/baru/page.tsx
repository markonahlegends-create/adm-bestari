import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Invoice Baru" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadWorkspaceData();
  return (
    <>
      <PageTop title="Invoice Baru" subtitle="Buat faktur penjualan baru" />
      <DocWorkspace kind="invoice" doc={newDocRecord("invoice") as never} isNew {...data} payments={[]} />
    </>
  );
}
