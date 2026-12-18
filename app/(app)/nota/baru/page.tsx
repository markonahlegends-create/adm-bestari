import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Buat Nota" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadWorkspaceData();
  return (
    <>
      <PageTop title="Buat Nota" subtitle="Nota Penjualan" />
      <DocWorkspace kind="nota" doc={newDocRecord("nota") as never} isNew {...data} payments={[]} />
    </>
  );
}
