import { DocListPage } from "@/components/DocList";

export const metadata = { title: "Nota Penjualan" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  return (
    <DocListPage
      cfg={{ kind: "nota", base: "/nota", title: "Nota", desc: "Nota penjualan barang/jasa untuk pembelian langsung.", newLabel: "Buat Nota", viewLabel: "Buka" }}
      searchParams={searchParams}
    />
  );
}
