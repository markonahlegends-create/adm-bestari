import { DocListPage } from "@/components/DocList";

export const metadata = { title: "Surat Jalan" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  return (
    <DocListPage
      cfg={{ kind: "delivery", base: "/surat-jalan", title: "Surat Jalan", desc: "Surat jalan untuk pengiriman barang kepada pelanggan.", newLabel: "Buat Surat Jalan", viewLabel: "Buka" }}
      searchParams={searchParams}
    />
  );
}
