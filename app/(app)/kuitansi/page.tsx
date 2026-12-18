import { DocListPage } from "@/components/DocList";

export const metadata = { title: "Kuitansi" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  return (
    <DocListPage
      cfg={{ kind: "receipt", base: "/kuitansi", title: "Kuitansi", desc: "Terima pembayaran dan terbitkan kuitansi resmi berkop brand.", newLabel: "Buat Kuitansi", viewLabel: "Buka" }}
      searchParams={searchParams}
    />
  );
}
