import PageTop from "@/components/PageTop";
import { PageHeader, StatCard } from "@/components/ui";
import ProductManager from "@/components/ProductManager";
import { listProducts } from "@/lib/queries";
import { formatRp } from "@/lib/format";
import { Package, Layers, Boxes, AlertTriangle } from "lucide-react";

export const metadata = { title: "Produk & Layanan" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const products = await listProducts();
  const jasa = products.filter((p) => p.category === "jasa");
  const fisik = products.filter((p) => p.category === "produk");
  const nilaiStok = fisik.reduce((s, p) => s + p.stock * p.cost, 0);
  const low = fisik.filter((p) => p.stock <= p.min_stock).length;

  return (
    <>
      <PageTop title="Produk & Layanan" subtitle="Katalog slot iklan, paket, event, buku, dan merchandise" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Produk & Layanan" desc="Item di sini bisa dipilih langsung saat membuat invoice, penawaran, nota, dan faktur pembelian. Stok produk fisik berkurang otomatis saat invoice diterbitkan." />
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total item" value={String(products.length)} tone="navy" icon={<Layers className="h-4 w-4" />} />
          <StatCard label="Jasa & paket" value={String(jasa.length)} hint="Slot iklan, paket, event" tone="sky" icon={<Package className="h-4 w-4" />} />
          <StatCard label="Produk fisik" value={String(fisik.length)} hint={`${low} stok menipis`} tone="gold" icon={<Boxes className="h-4 w-4" />} />
          <StatCard label="Nilai persediaan" value={formatRp(nilaiStok, { compact: true })} hint="Stok × harga pokok" tone="green" icon={<AlertTriangle className="h-4 w-4" />} />
        </div>
        <ProductManager products={products} />
      </main>
    </>
  );
}
