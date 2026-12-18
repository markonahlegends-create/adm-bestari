import { DocListPage } from "@/components/DocList";

export const metadata = { title: "Faktur Pembelian" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  return (
    <DocListPage
      cfg={{ kind: "bill", base: "/pembelian", title: "Faktur Pembelian", desc: "Tagihan dari vendor: percetakan, hosting, honor kontributor, dan pengeluaran lain.", newLabel: "Buat Faktur Pembelian", viewLabel: "Buka", showPaid: true }}
      searchParams={searchParams}
    />
  );
}
