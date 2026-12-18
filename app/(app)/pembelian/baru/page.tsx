import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Faktur Pembelian Baru" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadWorkspaceData();
  return (
    <>
      <PageTop title="Faktur Pembelian Baru" subtitle="Catat tagihan vendor dan utang usaha" />
      <DocWorkspace kind="bill" doc={newDocRecord("bill") as never} isNew {...data} payments={[]} />
    </>
  );
}
