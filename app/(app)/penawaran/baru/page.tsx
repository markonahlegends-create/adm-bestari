import PageTop from "@/components/PageTop";
import DocWorkspace from "@/components/DocWorkspace";
import { loadWorkspaceData, newDocRecord } from "@/lib/docPage";

export const metadata = { title: "Buat Penawaran" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const sp = await searchParams;
  const data = await loadWorkspaceData();
  const nataru = sp.template === "nataru";
  const base = newDocRecord("quote");
  const doc = nataru
    ? {
        ...base,
        brand: "swara-bestari",
        title: "Penawaran Paket Iklan 3 in 1 — Nataru, Ramadan & Idulfitri",
        meta: JSON.stringify({ template: "nataru" }),
        meta_parsed: { template: "nataru" } as Record<string, unknown>,
        items_parsed: [
          {
            description: "PAKET IKLAN 3 IN 1 — Nataru & Idulfitri (all in)",
            qty: 1,
            unit: "paket",
            price: 1_500_000,
            discount: 0,
            tax_rate: 0,
            account_code: "41200",
          },
        ],
      }
    : base;
  return (
    <>
      <PageTop
        title={nataru ? "Buat Penawaran Nataru" : "Buat Penawaran"}
        subtitle={nataru ? "Format baku Paket Iklan 3 in 1" : "Penawaran (Quote)"}
      />
      <DocWorkspace kind="quote" doc={doc as never} isNew {...data} payments={[]} />
    </>
  );
}
