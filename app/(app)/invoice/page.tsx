import { DocListPage } from "@/components/DocList";

export const metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  return (
    <DocListPage
      cfg={{ kind: "invoice", base: "/invoice", title: "Invoice", desc: "Faktur penjualan iklan, paket kemitraan, event, dan penjualan produk.", newLabel: "Buat Invoice", viewLabel: "Buka", showPaid: true }}
      searchParams={searchParams}
    />
  );
}
