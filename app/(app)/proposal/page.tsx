import Link from "next/link";
import PageTop from "@/components/PageTop";
import FilterBar from "@/components/FilterBar";
import { PageHeader, StatCard, EmptyState } from "@/components/ui";
import { listDocuments } from "@/lib/queries";
import { formatRp, formatDateShort, docStatusLabel, docStatusClass } from "@/lib/format";
import { brandLabel } from "@/lib/brands";
import { Plus, Eye, FileSignature, Send, CheckCircle2, TrendingUp, ArrowUpRight } from "lucide-react";

export const metadata = { title: "Proposal Penawaran" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  const sp = await searchParams;
  const docs = await listDocuments("quote", { search: sp.q, brand: sp.brand, status: sp.status });
  const totalValue = docs.reduce((s, d) => s + d.total, 0);
  const approved = docs.filter((d) => d.status === "disetujui");
  const sent = docs.filter((d) => d.status === "terkirim");

  return (
    <>
      <PageTop title="Proposal Penawaran" subtitle="Proposal kerja sama ber-kop brand dengan peta penempatan slot iklan situs" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle
          title="Proposal Penawaran"
          desc="Susunan proposal 5–6 halaman: profil media, peta visual slot iklan (wireframe halaman asli), tabel tarif, paket kemitraan, halaman paket momen (bila ditawarkan), rincian penawaran, dan lembar persetujuan."
          actions={<Link href="/proposal/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Buat Proposal</Link>}
        />

        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total proposal" value={String(docs.length)} hint="Semua brand" tone="navy" icon={<FileSignature className="h-4 w-4" />} />
          <StatCard label="Terkirim" value={String(sent.length)} hint={formatRp(sent.reduce((s, d) => s + d.total, 0), { compact: true })} tone="sky" icon={<Send className="h-4 w-4" />} />
          <StatCard label="Disetujui" value={String(approved.length)} hint={formatRp(approved.reduce((s, d) => s + d.total, 0), { compact: true })} tone="green" icon={<CheckCircle2 className="h-4 w-4" />} />
          <StatCard label="Nilai pipeline" value={formatRp(totalValue, { compact: true })} tone="gold" icon={<TrendingUp className="h-4 w-4" />} />
        </div>

        <div className="grid gap-3.5 md:grid-cols-2">
          {(["bestari-kids", "swara-bestari"] as const).map((b) => (
            <Link key={b} href={`/proposal/baru?brand=${b}`} className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-sm transition hover:-translate-y-0.5 ${b === "bestari-kids" ? "from-[#8f321f] via-[#a8641c] to-[#9c5f20]" : "from-[#14120f] via-[#3a3020] to-[#7d5c22]"}`}>
              <div className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
              <p className="relative text-[10px] font-extrabold uppercase tracking-[0.2em]">Template proposal</p>
              <p className={`relative mt-1 text-lg font-extrabold ${b === "bestari-kids" ? "font-bk-display" : "font-sb-display"}`}>Proposal {brandLabel(b)}</p>
              <p className="relative mt-1 max-w-[320px] text-[11px] leading-snug">
                {b === "bestari-kids" ? "Peta slot: beranda, halaman karya, galeri, dan ruang redaksi majalah anak." : "Peta slot: halaman depan, artikel, billboard, skyscraper, dan Mata Surat."}
              </p>
              <span className="relative mt-3 inline-flex items-center gap-1 text-xs font-bold"><Plus className="h-3.5 w-3.5" /> Buat proposal baru <ArrowUpRight className="h-3.5 w-3.5" /></span>
            </Link>
          ))}
        </div>

        <FilterBar
          searchPlaceholder="Cari nomor proposal, perihal, mitra…"
          fields={[
            { name: "brand", type: "select", label: "Brand", options: [{ value: "bestari-kids", label: "Bestari Kids" }, { value: "swara-bestari", label: "Swara Bestari" }] },
            { name: "status", type: "select", label: "Status", options: [{ value: "draft", label: "Draft" }, { value: "terkirim", label: "Terkirim" }, { value: "disetujui", label: "Disetujui" }, { value: "ditolak", label: "Ditolak" }] },
          ]}
        />

        {docs.length === 0 ? (
          <EmptyState title="Belum ada proposal" desc="Buat proposal penawaran lengkap dengan peta slot iklan untuk calon mitra." action={<Link href="/proposal/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Buat Proposal</Link>} />
        ) : (
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>No. Proposal</th><th>Tanggal</th><th>Mitra</th><th>Perihal</th><th>Brand</th><th className="num">Nilai</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {docs.map((d) => (
                    <tr key={d.id}>
                      <td><Link href={`/proposal/${d.id}`} className="font-bold text-[#1f2a44] hover:text-[#a63d28]">{d.doc_no}</Link></td>
                      <td className="whitespace-nowrap text-xs text-[#5b6478]">{formatDateShort(d.doc_date)}</td>
                      <td className="max-w-[170px] truncate">{d.contact_name || "Umum"}</td>
                      <td className="max-w-[230px] truncate text-xs text-[#5b6478]">{d.title || "—"}</td>
                      <td className="text-xs font-semibold">{brandLabel(d.brand)}</td>
                      <td className="num font-semibold">{formatRp(d.total)}</td>
                      <td><span className={`badge ${docStatusClass(d.status)}`}>{docStatusLabel(d.status)}</span></td>
                      <td><Link href={`/proposal/${d.id}`} className="btn btn-ghost btn-sm"><Eye className="h-3.5 w-3.5" /> Buka</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
