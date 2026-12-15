import Link from "next/link";
import PageTop from "@/components/PageTop";
import FilterBar from "@/components/FilterBar";
import { PageHeader, EmptyState } from "@/components/ui";
import { listDocuments } from "@/lib/queries";
import { formatRp, formatDateShort, docStatusLabel, docStatusClass } from "@/lib/format";
import { brandLabel } from "@/lib/brands";
import { Plus, Eye, ArrowRight } from "lucide-react";

export interface DocListConfig {
  kind: string;
  base: string; // /invoice
  title: string;
  desc: string;
  newLabel: string;
  viewLabel: string;
  showPaid?: boolean;
  brandFilter?: boolean;
}

export async function DocListPage({ cfg, searchParams }: { cfg: DocListConfig; searchParams: Promise<{ q?: string; brand?: string; status?: string }> }) {
  const sp = await searchParams;
  const docs = await listDocuments(cfg.kind, { search: sp.q, brand: sp.brand, status: sp.status });
  return (
    <>
      <PageTop title={cfg.title} subtitle={cfg.desc} />
      <main className="flex-1 p-4 lg:p-7">
        <PageHeader
          title={cfg.title}
          desc={cfg.desc}
          actions={
            <Link href={`${cfg.base}/baru`} className="btn btn-brand btn-sm">
              <Plus className="h-4 w-4" /> {cfg.newLabel}
            </Link>
          }
        />
        <FilterBar
          searchPlaceholder="Cari nomor, perihal, pelanggan…"
          fields={[
            { name: "brand", type: "select", label: "Brand", options: [{ value: "bestari-kids", label: "Bestari Kids" }, { value: "swara-bestari", label: "Swara Bestari" }] },
            {
              name: "status", type: "select", label: "Status",
              options: cfg.kind === "invoice" || cfg.kind === "bill"
                ? [{ value: "draft", label: "Draft" }, { value: "terkirim", label: "Terkirim" }, { value: "sebagian", label: "Dibayar Sebagian" }, { value: "lunas", label: "Lunas" }, { value: "jatuh_tempo", label: "Jatuh Tempo" }, { value: "batal", label: "Batal" }]
                : cfg.kind === "quote"
                ? [{ value: "draft", label: "Draft" }, { value: "terkirim", label: "Terkirim" }, { value: "disetujui", label: "Disetujui" }, { value: "ditolak", label: "Ditolak" }]
                : cfg.kind === "po"
                ? [{ value: "draft", label: "Draft" }, { value: "dikirim", label: "Dikirim" }, { value: "diterima", label: "Diterima" }, { value: "batal", label: "Batal" }]
                : [{ value: "terkirim", label: "Aktif" }, { value: "lunas", label: "Lunas" }, { value: "dikirim", label: "Dikirim" }, { value: "diterima", label: "Diterima" }, { value: "batal", label: "Batal" }],
            },
          ]}
        />

        {docs.length === 0 ? (
          <EmptyState
            title={`Belum ada ${cfg.title.toLowerCase()}`}
            desc="Mulai dengan membuat dokumen baru. Nomor dokumen dibuat otomatis."
            action={<Link href={`${cfg.base}/baru`} className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> {cfg.newLabel}</Link>}
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>No. Dokumen</th>
                    <th>Tanggal</th>
                    <th>{cfg.kind === "bill" || cfg.kind === "po" ? "Vendor" : "Pelanggan"}</th>
                    <th>Perihal</th>
                    <th>Brand</th>
                    <th className="num">Total</th>
                    {cfg.showPaid && <th className="num">Dibayar</th>}
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {docs.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <Link href={`${cfg.base}/${d.id}`} className="font-bold text-[#1f2a44] hover:text-[#a63d28]">
                          {d.doc_no}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-xs text-[#5b6478]">{formatDateShort(d.doc_date)}</td>
                      <td className="max-w-[190px] truncate">{d.contact_name || "Umum"}</td>
                      <td className="max-w-[240px] truncate text-xs text-[#5b6478]">{d.title || "—"}</td>
                      <td className="text-xs font-semibold text-[#5b6478]">{brandLabel(d.brand)}</td>
                      <td className="num font-semibold">{formatRp(d.total)}</td>
                      {cfg.showPaid && <td className="num text-xs text-[#5b6478]">{formatRp(d.paid)}</td>}
                      <td>
                        <span className={`badge ${docStatusClass(d.status)}`}>{docStatusLabel(d.status)}</span>
                      </td>
                      <td>
                        <Link href={`${cfg.base}/${d.id}`} className="btn btn-ghost btn-sm">
                          <Eye className="h-3.5 w-3.5" /> {cfg.viewLabel} <ArrowRight className="h-3 w-3" />
                        </Link>
                      </td>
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
