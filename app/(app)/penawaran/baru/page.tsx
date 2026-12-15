import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Buat Penawaran" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const data = await loadWorkspaceData();
  return (
    <>
      <PageTop title="Buat Penawaran" subtitle="Penawaran (Quote)" />
      <DocWorkspace kind="quote" doc={newDocRecord("quote") as never} isNew {...data} payments={[]} />
    </>
  );
}
