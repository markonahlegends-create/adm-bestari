import Link from "next/link";
import PageTop from "@/components/PageTop";
import FilterBar from "@/components/FilterBar";
import { PageHeader, EmptyState } from "@/components/ui";
import { all } from "@/lib/db";
import { formatDateShort } from "@/lib/format";
import { brandLabel } from "@/lib/brands";
import { LETTER_TYPES } from "@/components/docs/SuratDocs";
import { Plus, Eye, Mail, ArrowUpRight } from "lucide-react";

export const metadata = { title: "Surat-Menyurat" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; type?: string }> }) {
  const sp = await searchParams;
  const where = ["1=1"];
  const params: unknown[] = [];
  if (sp.q) { where.push("(lower(letter_no) LIKE ? OR lower(subject) LIKE ? OR lower(recipient) LIKE ?)"); const q = `%${sp.q.toLowerCase()}%`; params.push(q, q, q); }
  if (sp.brand) { where.push("brand = ?"); params.push(sp.brand); }
  if (sp.type) { where.push("type = ?"); params.push(sp.type); }
  const letters = await all<{ id: number; letter_no: string; brand: string; letter_date: string; type: string; recipient: string; subject: string }>(
    `SELECT id, letter_no, brand, letter_date, type, recipient, subject FROM letters WHERE ${where.join(" AND ")} ORDER BY letter_date DESC, id DESC LIMIT 300`,
    ...params
  );
  const withKop = [
    { key: "bestari-kids", label: "Kop Bestari Kids", desc: "Palet kertas hangat, terracotta & kunyit, ornamen bunga matahari, tipografi Fraunces.", cls: "from-[#a63d28] to-[#e3a72f]" },
    { key: "swara-bestari", label: "Kop Swara Bestari", desc: "Kertas gading, emas & tinta, bingkai rambut emas, tipografi Bodoni Moda.", cls: "from-[#14120f] to-[#b08736]" },
  ];

  return (
    <>
      <PageTop title="Surat-Menyurat" subtitle="Surat resmi dengan dua pilihan kop: Bestari Kids dan Swara Bestari" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader
          title="Surat-Menyurat"
          desc="Buat surat resmi, undangan, penawaran, permohonan, dan surat tugas. Setiap surat memakai kop sesuai brand yang dipilih."
          actions={<Link href="/surat/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Buat Surat</Link>}
        />

        <div className="grid gap-3.5 md:grid-cols-2">
          {withKop.map((k) => (
            <Link key={k.key} href={`/surat/baru?brand=${k.key}`} className={`group relative flex items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-sm transition hover:-translate-y-0.5 ${k.cls}`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/15"><Mail className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold">{k.label}</p>
                <p className="mt-0.5 text-[11px] leading-snug opacity-85">{k.desc}</p>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 opacity-70 transition group-hover:opacity-100" />
            </Link>
          ))}
        </div>

        <FilterBar
          searchPlaceholder="Cari nomor surat, perihal, penerima…"
          fields={[
            { name: "brand", type: "select", label: "Kop", options: [{ value: "bestari-kids", label: "Bestari Kids" }, { value: "swara-bestari", label: "Swara Bestari" }] },
            { name: "type", type: "select", label: "Jenis surat", options: Object.entries(LETTER_TYPES).map(([k, v]) => ({ value: k, label: v.label })) },
          ]}
        />

        {letters.length === 0 ? (
          <EmptyState title="Belum ada surat" desc="Mulai buat surat resmi pertama Anda dengan kop pilihan." action={<Link href="/surat/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Buat Surat</Link>} />
        ) : (
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Nomor Surat</th><th>Tanggal</th><th>Jenis</th><th>Perihal</th><th>Kepada</th><th>Kop</th><th /></tr></thead>
                <tbody>
                  {letters.map((l) => (
                    <tr key={l.id}>
                      <td><Link href={`/surat/${l.id}`} className="font-bold text-[#1f2a44] hover:text-[#a63d28]">{l.letter_no}</Link></td>
                      <td className="whitespace-nowrap text-xs text-[#5b6478]">{formatDateShort(l.letter_date)}</td>
                      <td className="text-xs">{LETTER_TYPES[l.type]?.label ?? l.type}</td>
                      <td className="max-w-[260px] truncate text-sm">{l.subject || "—"}</td>
                      <td className="max-w-[180px] truncate text-xs text-[#5b6478]">{l.recipient}</td>
                      <td><span className={`badge ${l.brand === "swara-bestari" ? "badge-gold" : "badge-brand"}`}>{brandLabel(l.brand)}</span></td>
                      <td><Link href={`/surat/${l.id}`} className="btn btn-ghost btn-sm"><Eye className="h-3.5 w-3.5" /> Buka</Link></td>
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
