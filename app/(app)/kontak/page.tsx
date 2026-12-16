import Link from "next/link";
import PageTop from "@/components/PageTop";
import FilterBar from "@/components/FilterBar";
import { PageHeader, StatCard, EmptyState } from "@/components/ui";
import { all } from "@/lib/db";
import { formatRp } from "@/lib/format";
import { Plus, Pencil, Users, UserCheck, Building2, Wallet } from "lucide-react";

export const metadata = { title: "Kontak" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const sp = await searchParams;
  const where = ["1=1"];
  const params: unknown[] = [];
  if (sp.q) { where.push("(lower(c.name) LIKE ? OR lower(c.company_name) LIKE ? OR lower(c.email) LIKE ? OR lower(c.phone) LIKE ?)"); const q = `%${sp.q.toLowerCase()}%`; params.push(q, q, q, q); }
  if (sp.type) { where.push("c.type = ?"); params.push(sp.type); }
  const contacts = await all<{ id: number; code: string; name: string; type: string; company_name: string; email: string; phone: string; city: string; receivable: number; payable: number; docs: number }>(
    `SELECT c.*, 
            COALESCE((SELECT SUM(d.total - d.paid) FROM documents d WHERE d.contact_id = c.id AND d.kind = 'invoice' AND d.status IN ('terkirim','sebagian','jatuh_tempo')), 0) AS receivable,
            COALESCE((SELECT SUM(d.total - d.paid) FROM documents d WHERE d.contact_id = c.id AND d.kind = 'bill' AND d.status IN ('terkirim','sebagian','jatuh_tempo')), 0) AS payable,
            (SELECT COUNT(*) FROM documents d WHERE d.contact_id = c.id) AS docs
       FROM contacts c WHERE ${where.join(" AND ")} ORDER BY c.name`,
    ...params
  );
  const totalAr = contacts.reduce((s, c) => s + c.receivable, 0);
  const totalAp = contacts.reduce((s, c) => s + c.payable, 0);
  const customers = contacts.filter((c) => c.type === "customer" || c.type === "both").length;
  const vendors = contacts.filter((c) => c.type === "vendor" || c.type === "both").length;

  return (
    <>
      <PageTop title="Kontak" subtitle="Pelanggan, mitra iklan, dan vendor" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Kontak" desc="Database pelanggan, mitra kerja sama, dan vendor. Saldo piutang dan utang dihitung otomatis dari dokumen." actions={<Link href="/kontak/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Tambah Kontak</Link>} />

        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total kontak" value={String(contacts.length)} tone="navy" icon={<Users className="h-4 w-4" />} />
          <StatCard label="Pelanggan / mitra" value={String(customers)} hint={`${vendors} vendor`} tone="green" icon={<UserCheck className="h-4 w-4" />} />
          <StatCard label="Total piutang" value={formatRp(totalAr, { compact: true })} tone="gold" icon={<Wallet className="h-4 w-4" />} href="/laporan/piutang" />
          <StatCard label="Total utang" value={formatRp(totalAp, { compact: true })} tone="brand" icon={<Building2 className="h-4 w-4" />} href="/laporan/utang" />
        </div>

        <FilterBar
          searchPlaceholder="Cari nama, perusahaan, email…"
          fields={[{ name: "type", type: "select", label: "Tipe", options: [{ value: "customer", label: "Pelanggan" }, { value: "vendor", label: "Vendor" }, { value: "both", label: "Keduanya" }] }]}
        />

        {contacts.length === 0 ? (
          <EmptyState title="Belum ada kontak" desc="Tambahkan pelanggan atau vendor pertama Anda." action={<Link href="/kontak/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Tambah Kontak</Link>} />
        ) : (
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Kode</th><th>Nama</th><th>Perusahaan</th><th>Kontak</th><th>Tipe</th><th className="num">Piutang</th><th className="num">Utang</th><th className="num">Dokumen</th><th /></tr></thead>
                <tbody>
                  {contacts.map((c) => (
                    <tr key={c.id}>
                      <td className="font-mono text-[11px] font-bold text-[#5f6a7d]">{c.code}</td>
                      <td><Link href={`/kontak/${c.id}`} className="font-bold text-[#1f2a44] hover:text-[#a63d28]">{c.name}</Link>{c.city ? <span className="block text-[11px] text-[#5f6a7d]">{c.city}</span> : null}</td>
                      <td className="max-w-[200px] truncate text-sm">{c.company_name || "—"}</td>
                      <td className="max-w-[200px] text-xs text-[#5b6478]"><span className="block truncate">{c.email || "—"}</span><span className="block truncate">{c.phone}</span></td>
                      <td><span className={`badge ${c.type === "customer" ? "badge-green" : c.type === "vendor" ? "badge-sky" : "badge-gold"}`}>{c.type === "customer" ? "Pelanggan" : c.type === "vendor" ? "Vendor" : "Pelanggan & Vendor"}</span></td>
                      <td className="num text-xs font-semibold text-[#1f2a44]">{c.receivable > 0 ? formatRp(c.receivable) : "—"}</td>
                      <td className="num text-xs font-semibold text-rose-600">{c.payable > 0 ? formatRp(c.payable) : "—"}</td>
                      <td className="num text-xs text-[#5f6a7d]">{c.docs}</td>
                      <td><Link href={`/kontak/${c.id}`} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" /> Ubah</Link></td>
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
