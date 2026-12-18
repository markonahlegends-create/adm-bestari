import Link from "next/link";
import PageTop from "@/components/PageTop";
import { PageHeader, EmptyState } from "@/components/ui";
import { searchAll } from "@/app/actions/letters";
import { formatRp } from "@/lib/format";
import { Search, FileText, Users, Mail, Package } from "lucide-react";

export const metadata = { title: "Pencarian" };
export const dynamic = "force-dynamic";

function docHref(d: { id: number; doc_no: string; kind: string }): string {
  const map: Record<string, string> = { invoice: "/invoice", quote: "/penawaran", receipt: "/kuitansi", nota: "/nota", delivery: "/surat-jalan", po: "/pembelian/pesanan", bill: "/pembelian" };
  return `${map[d.kind] ?? "/invoice"}/${d.id}`;
}
const KIND_LABEL: Record<string, string> = { invoice: "Invoice", quote: "Penawaran", receipt: "Kuitansi", nota: "Nota", delivery: "Surat Jalan", po: "Pesanan Pembelian", bill: "Faktur Pembelian" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const res = q ? await searchAll(q) : { invoices: [], contacts: [], letters: [], products: [] };
  const total = res.invoices.length + res.contacts.length + res.letters.length + res.products.length;

  return (
    <>
      <PageTop title="Pencarian" subtitle={q ? `Hasil untuk “${q}”` : "Cari dokumen, kontak, surat, dan produk"} />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Pencarian Global" desc="Cari berdasarkan nomor dokumen, nama, email, perihal surat, atau SKU." />
        <form action="/cari" className="no-print relative max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5f6a7d]" />
          <input name="q" defaultValue={q} placeholder="mis. INV-2026, Telkom, penawaran, buku…" className="w-full rounded-xl border border-[#1f2a44]/15 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#a63d28]" />
        </form>

        {!q ? (
          <EmptyState title="Mulai mengetik kata kunci" desc="Hasil pencarian akan muncul di sini." />
        ) : total === 0 ? (
          <EmptyState title={`Tidak ada hasil untuk “${q}”`} desc="Coba kata kunci lain atau periksa ejaan." />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {res.invoices.length > 0 && (
              <div className="card overflow-hidden">
                <h3 className="flex items-center gap-2 border-b border-[#1f2a44]/8 px-4 py-3 text-sm font-extrabold text-[#1f2a44]"><FileText className="h-4 w-4 text-[#a63d28]" /> Dokumen ({res.invoices.length})</h3>
                <ul className="divide-y divide-[#1f2a44]/5">
                  {res.invoices.map((d) => (
                    <li key={`${d.kind}-${d.id}`}>
                      <Link href={docHref(d)} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#faf7f0]">
                        <span className="min-w-0"><b className="text-[#1f2a44]">{d.doc_no}</b><span className="ml-2 text-[11px] font-semibold uppercase tracking-wide text-[#5f6a7d]">{KIND_LABEL[d.kind] ?? d.kind}</span><span className="block truncate text-xs text-[#5b6478]">{d.title}</span></span>
                        <span className="shrink-0 text-xs font-semibold">{formatRp(d.total)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {res.contacts.length > 0 && (
              <div className="card overflow-hidden">
                <h3 className="flex items-center gap-2 border-b border-[#1f2a44]/8 px-4 py-3 text-sm font-extrabold text-[#1f2a44]"><Users className="h-4 w-4 text-[#2f6690]" /> Kontak ({res.contacts.length})</h3>
                <ul className="divide-y divide-[#1f2a44]/5">
                  {res.contacts.map((c) => (<li key={c.id}><Link href={`/kontak/${c.id}`} className="flex items-center justify-between px-4 py-2.5 hover:bg-[#faf7f0]"><b className="text-[#1f2a44]">{c.name}</b><span className="text-xs text-[#5b6478]">{c.email}</span></Link></li>))}
                </ul>
              </div>
            )}
            {res.letters.length > 0 && (
              <div className="card overflow-hidden">
                <h3 className="flex items-center gap-2 border-b border-[#1f2a44]/8 px-4 py-3 text-sm font-extrabold text-[#1f2a44]"><Mail className="h-4 w-4 text-[#7d5c22]" /> Surat ({res.letters.length})</h3>
                <ul className="divide-y divide-[#1f2a44]/5">
                  {res.letters.map((l) => (<li key={l.id}><Link href={`/surat/${l.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#faf7f0]"><b className="text-[#1f2a44]">{l.letter_no}</b><span className="truncate text-xs text-[#5b6478]">{l.subject}</span></Link></li>))}
                </ul>
              </div>
            )}
            {res.products.length > 0 && (
              <div className="card overflow-hidden">
                <h3 className="flex items-center gap-2 border-b border-[#1f2a44]/8 px-4 py-3 text-sm font-extrabold text-[#1f2a44]"><Package className="h-4 w-4 text-[#2f6b4a]" /> Produk ({res.products.length})</h3>
                <ul className="divide-y divide-[#1f2a44]/5">
                  {res.products.map((p) => (<li key={p.id}><Link href="/produk" className="flex items-center justify-between px-4 py-2.5 hover:bg-[#faf7f0]"><b className="text-[#1f2a44]">{p.name}</b><span className="font-mono text-[11px] text-[#5f6a7d]">{p.sku}</span></Link></li>))}
                </ul>
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
