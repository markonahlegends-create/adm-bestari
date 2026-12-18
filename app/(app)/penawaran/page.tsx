import { DocListPage } from "@/components/DocList";

export const metadata = { title: "Penawaran Harga" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  return (
    <DocListPage
      cfg={{ kind: "quote", base: "/penawaran", title: "Penawaran", desc: "Surat penawaran harga kepada calon pelanggan.", newLabel: "Buat Penawaran", viewLabel: "Buka" }}
      searchParams={searchParams}
    />
  );
}
