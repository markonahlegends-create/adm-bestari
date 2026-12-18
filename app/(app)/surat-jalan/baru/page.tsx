import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Buat Surat Jalan" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadWorkspaceData();
  return (
    <>
      <PageTop title="Buat Surat Jalan" subtitle="Bukti Pengiriman Barang" />
      <DocWorkspace kind="delivery" doc={newDocRecord("delivery") as never} isNew {...data} payments={[]} />
    </>
  );
}
