import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Pesanan Pembelian Baru" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadWorkspaceData();
  return (
    <>
      <PageTop title="Pesanan Pembelian Baru" subtitle="Purchase order untuk vendor" />
      <DocWorkspace kind="po" doc={newDocRecord("po") as never} isNew {...data} payments={[]} />
    </>
  );
}
