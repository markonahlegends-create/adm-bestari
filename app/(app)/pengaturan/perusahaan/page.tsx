import PageTop from "@/components/PageTop";
import { PageHeader, SectionCard } from "@/components/ui";
import { getCompany } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { saveCompany } from "@/app/actions/admin";
import { Building2, Landmark, ShieldAlert, Save, Hash } from "lucide-react";

export const metadata = { title: "Profil Perusahaan" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const company = await getCompany();
  const session = await getSession();
  const isSuper = session?.role === "super_admin";

  return (
    <>
      <PageTop title="Profil Perusahaan" subtitle="Data badan usaha, rekening bank, dan penomoran dokumen" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Profil Perusahaan" desc="Data ini tampil di kop, footer dokumen, laporan, dan sebagai entitas induk kedua brand." />

        {!isSuper && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            Hanya Super Admin yang dapat mengubah profil perusahaan. Anda masuk sebagai {session?.role === "admin" ? "Admin" : "Staf"} — formulir dalam mode baca.
          </div>
        )}

        <form action={saveCompany} className="space-y-5">
          <fieldset disabled={!isSuper} className="space-y-5">
            <SectionCard title="Identitas Badan Usaha" desc="Nama, legalitas, dan kontak resmi" className="[&_input]:disabled:bg-[#f4f1ea] [&_input]:disabled:text-[#5b6478]">
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <div><label className="label">Nama perusahaan</label><input name="name" defaultValue={company.name} className="input" required /></div>
                <div><label className="label">Nama legal (PT/CV)</label><input name="legal_name" defaultValue={company.legal_name} className="input" placeholder="mis. PT Bestari Media Nusantara" /></div>
                <div><label className="label">NPWP</label><input name="npwp" defaultValue={company.npwp} className="input" placeholder="00.000.000.0-000.000" /></div>
                <div><label className="label">Tahun berdiri</label><input name="founded" defaultValue={company.founded} className="input" placeholder="2026" /></div>
                <div className="sm:col-span-2"><label className="label">Alamat</label><textarea name="address" defaultValue={company.address} className="textarea" rows={2} /></div>
                <div><label className="label">Kota</label><input name="city" defaultValue={company.city} className="input" /></div>
                <div><label className="label">Provinsi</label><input name="province" defaultValue={company.province} className="input" /></div>
                <div><label className="label">Kode pos</label><input name="postal_code" defaultValue={company.postal_code} className="input" /></div>
                <div><label className="label">Alamat NPWP</label><input name="npwp_address" defaultValue={company.npwp_address} className="input" /></div>
                <div><label className="label">Telepon</label><input name="phone" defaultValue={company.phone} className="input" /></div>
                <div><label className="label">Email</label><input name="email" type="email" defaultValue={company.email} className="input" /></div>
                <div><label className="label">Website</label><input name="website" defaultValue={company.website} className="input" /></div>
                <div><label className="label">Nama direktur / pimpinan</label><input name="director_name" defaultValue={company.director_name} className="input" /></div>
                <div><label className="label">Jabatan direktur</label><input name="director_title" defaultValue={company.director_title} className="input" /></div>
                <div className="sm:col-span-2"><label className="label">Catatan perusahaan</label><textarea name="notes" defaultValue={company.notes} className="textarea" rows={2} /></div>
              </div>
            </SectionCard>

            <SectionCard title="Rekening Bank & Pajak Default" desc="Ditampilkan di blok pembayaran invoice dan kuitansi">
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <div><label className="label">Nama bank</label><input name="bank_name" defaultValue={company.bank_name} className="input" /></div>
                <div><label className="label">Nomor rekening</label><input name="bank_account" defaultValue={company.bank_account} className="input" /></div>
                <div><label className="label">Atas nama</label><input name="bank_holder" defaultValue={company.bank_holder} className="input" /></div>
                <div><label className="label">Tarif PPN default (%)</label><input name="default_tax_rate" type="number" defaultValue={company.default_tax_rate} className="input" /></div>
              </div>
            </SectionCard>

            <SectionCard title="Penomoran Dokumen" desc="Awalan (prefix) nomor dokumen otomatis — format: PREFIX-TAHUN-0001">
              <div className="grid gap-4 p-5 sm:grid-cols-5">
                <div><label className="label">Invoice</label><input name="invoice_prefix" defaultValue={company.invoice_prefix} className="input" /></div>
                <div><label className="label">Kuitansi</label><input name="receipt_prefix" defaultValue={company.receipt_prefix} className="input" /></div>
                <div><label className="label">Surat</label><input name="letter_prefix" defaultValue={company.letter_prefix} className="input" /></div>
                <div><label className="label">Penawaran</label><input name="quote_prefix" defaultValue={company.quote_prefix} className="input" /></div>
                <div><label className="label">Surat Jalan</label><input name="delivery_prefix" defaultValue={company.delivery_prefix} className="input" /></div>
              </div>
            </SectionCard>

            {isSuper && (
              <div className="flex justify-end">
                <button type="submit" className="btn btn-brand"><Save className="h-4 w-4" /> Simpan profil perusahaan</button>
              </div>
            )}
          </fieldset>
        </form>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1f2a44]/8 text-[#1f2a44]"><Building2 className="h-5 w-5" /></span><div><p className="text-xs font-bold uppercase tracking-wider text-[#5f6a7d]">Entitas</p><p className="text-sm font-extrabold text-[#1f2a44]">{company.name}</p></div></div>
          <div className="card flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1f2a44]/8 text-[#1f2a44]"><Landmark className="h-5 w-5" /></span><div><p className="text-xs font-bold uppercase tracking-wider text-[#5f6a7d]">Rekening utama</p><p className="text-sm font-extrabold text-[#1f2a44]">{company.bank_name} {company.bank_account}</p></div></div>
          <div className="card flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1f2a44]/8 text-[#1f2a44]"><Hash className="h-5 w-5" /></span><div><p className="text-xs font-bold uppercase tracking-wider text-[#5f6a7d]">Prefix invoice</p><p className="text-sm font-extrabold text-[#1f2a44]">{company.invoice_prefix}-{new Date().getFullYear()}-0001</p></div></div>
        </div>
      </main>
    </>
  );
}
