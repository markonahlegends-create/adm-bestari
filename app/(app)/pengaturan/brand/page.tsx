import PageTop from "@/components/PageTop";
import { PageHeader, SectionCard } from "@/components/ui";
import { getBrands, getCompany } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { saveBrandAction } from "@/app/actions/admin";
import { Kop } from "@/components/docs/Kop";
import { ShieldAlert, Save } from "lucide-react";

export const metadata = { title: "Profil Brand & Kop" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const brands = await getBrands();
  const company = await getCompany();
  const session = await getSession();
  const isSuper = session?.role === "super_admin";

  return (
    <>
      <PageTop title="Profil Brand & Kop Surat" subtitle="Identitas dua brand media dan pratinjau kop surat masing-masing" />
      <main className="flex-1 space-y-6 p-4 lg:p-7">
        <PageHeader hideTitle title="Profil Brand & Kop" desc="Setiap brand punya kop surat dengan ciri khas sendiri: Bestari Kids bernuansa hangat-inklusif, Swara Bestari bernuansa editorial-klasik." />

        {!isSuper && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            <ShieldAlert className="h-5 w-5 shrink-0" /> Hanya Super Admin yang dapat mengubah profil brand.
          </div>
        )}

        {(["bestari-kids", "swara-bestari"] as const).map((key) => {
          const b = brands[key];
          const isKids = key === "bestari-kids";
          return (
            <div key={key} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
              <SectionCard
                title={b.name}
                desc={isKids ? "Kop Bestari Kids — palet terracotta, kunyit, daun; ornamen bunga; tipografi Fraunces." : "Kop Swara Bestari — palet emas, tinta, gading; bingkai rambut emas & ornamen belah ketupat; tipografi Bodoni Moda."}
                className={isKids ? "border-t-4 !border-t-[#a63d28]" : "border-t-4 !border-t-[#7d5c22]"}
              >
                <form action={saveBrandAction.bind(null, key)}>
                  <fieldset disabled={!isSuper} className="space-y-0">
                    <div className="grid gap-4 p-5 sm:grid-cols-2">
                      <div><label className="label">Nama brand</label><input name="name" defaultValue={b.name} className="input" /></div>
                      <div><label className="label">Nama legal / penerbit</label><input name="legalName" defaultValue={b.legalName} className="input" /></div>
                      <div className="sm:col-span-2"><label className="label">Tagline</label><input name="tagline" defaultValue={b.tagline} className="input" /></div>
                      <div className="sm:col-span-2"><label className="label">Tentang singkat</label><textarea name="about" defaultValue={b.about} className="textarea" rows={2} /></div>
                      <div><label className="label">Website</label><input name="website" defaultValue={b.website} className="input" /></div>
                      <div><label className="label">Tahun berdiri</label><input name="established" defaultValue={b.established} className="input" /></div>
                      <div><label className="label">Email resmi</label><input name="email" defaultValue={b.email} className="input" /></div>
                      <div><label className="label">Telepon</label><input name="phone" defaultValue={b.phone} className="input" /></div>
                      <div><label className="label">WhatsApp</label><input name="whatsapp" defaultValue={b.whatsapp} className="input" /></div>
                      <div><label className="label">Kota</label><input name="city" defaultValue={b.city} className="input" /></div>
                      <div className="sm:col-span-2"><label className="label">Alamat redaksi</label><textarea name="address" defaultValue={b.address} className="textarea" rows={2} /></div>
                      <div><label className="label">Penandatangan (nama)</label><input name="signerName" defaultValue={b.signerName} className="input" /></div>
                      <div><label className="label">Jabatan penandatangan</label><input name="signerTitle" defaultValue={b.signerTitle} className="input" /></div>
                      <div><label className="label">NPWP brand</label><input name="npwp" defaultValue={b.npwp} className="input" /></div>
                      <div><label className="label">Bank</label><input name="bankName" defaultValue={b.bankName} className="input" /></div>
                      <div><label className="label">No. rekening</label><input name="bankAccount" defaultValue={b.bankAccount} className="input" /></div>
                      <div><label className="label">Atas nama</label><input name="bankHolder" defaultValue={b.bankHolder} className="input" /></div>
                    </div>
                    {isSuper && (
                      <div className="flex justify-end border-t border-[#1f2a44]/8 px-5 py-4">
                        <button type="submit" className="btn btn-brand"><Save className="h-4 w-4" /> Simpan profil {b.name}</button>
                      </div>
                    )}
                  </fieldset>
                </form>
              </SectionCard>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#5b6478]">Pratinjau kop surat</p>
                  <div className="flex gap-2 text-[10px] font-semibold">
                    {[b.paper, b.ink, b.accent, b.accentSoft].map((c) => (
                      <span key={c} className="flex items-center gap-1 rounded-full border border-[#1f2a44]/10 bg-white px-2 py-0.5 font-mono">{c}</span>
                    ))}
                  </div>
                </div>
                <div className="overflow-hidden rounded-2xl border border-[#1f2a44]/10 bg-[#e9e3d6] p-3">
                  <div className="sheet-zoom mx-auto w-fit">
                    <article className="sheet !min-h-0" style={{ background: b.paper }}>
                      <Kop brand={b} compact />
                      <div className={`px-9 pb-8 pt-5 ${isKids ? "" : "font-sb-body"}`}>
                        <p className="text-[10px] text-[#5f5a4c]">Nomor&nbsp;&nbsp;: {isKids ? "SRT/2026/0001" : "SRT/2026/0001"}</p>
                        <p className="text-[10px] text-[#5f5a4c]">Perihal : Contoh pratinjau kop surat</p>
                        <div className="mt-4 space-y-2 text-[11px] leading-relaxed" style={{ color: b.ink }}>
                          <p>Dengan hormat,</p>
                          <p className="text-justify">Ini adalah pratinjau kop surat {b.name}. Seluruh elemen — logo, garis, ornamen, tipografi, dan tata letak — dihasilkan dari data profil brand di samping sehingga perubahan langsung terlihat di sini dan pada semua dokumen yang dicetak.</p>
                          <p className="text-justify">Kop ini digunakan pada surat resmi, invoice, kuitansi, nota, surat jalan, dan proposal penawaran.</p>
                        </div>
                      </div>
                      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} />}
                    </article>
                  </div>
                </div>
                <p className="text-[11px] text-[#5f6a7d]">Entitas induk: {company.name} · {company.city}</p>
              </div>
            </div>
          );
        })}
      </main>
    </>
  );
}
