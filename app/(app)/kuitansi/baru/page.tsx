import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Buat Kuitansi" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadWorkspaceData();
  return (
    <>
      <PageTop title="Buat Kuitansi" subtitle="Tanda Terima Pembayaran" />
      <DocWorkspace kind="receipt" doc={newDocRecord("receipt") as never} isNew {...data} payments={[]} />
    </>
  );
}
