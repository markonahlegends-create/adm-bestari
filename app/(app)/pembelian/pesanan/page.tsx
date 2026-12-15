import { DocListPage } from "@/components/DocList";

export const metadata = { title: "Pesanan Pembelian (PO)" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  return (
    <DocListPage
      cfg={{ kind: "po", base: "/pembelian/pesanan", title: "Pesanan Pembelian (PO)", desc: "Purchase order ke vendor; konversi satu klik menjadi faktur pembelian.", newLabel: "Buat PO", viewLabel: "Buka" }}
      searchParams={searchParams}
    />
  );
}
