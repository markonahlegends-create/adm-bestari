"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Save, Trash2, Sparkles } from "lucide-react";
import type { Brand, BrandKey, Company, Contact } from "@/lib/types";
import ContactPicker from "@/components/ContactPicker";
import { LETTER_TYPES, LetterSheet } from "@/components/docs/SuratDocs";
import { saveLetter, deleteLetter } from "@/app/actions/letters";

export interface LetterForm {
  id?: number;
  letter_no?: string;
  brand: string;
  letter_date: string;
  type: string;
  recipient: string;
  recipient_address: string;
  subject: string;
  body: string;
  lampiran: string;
  tembusan: string;
  signer: string;
  signer_title: string;
}

const TEMPLATES: Record<string, { subject: string; body: (brandName: string, company: string) => string }> = {
  surat_resmi: {
    subject: "Pemberitahuan Kegiatan",
    body: () => "Sehubungan dengan program kegiatan yang akan kami selenggarakan, kami bermaksud menyampaikan informasi berikut kepada Bapak/Ibu:\n\nKami berharap Bapak/Ibu dapat mendukung dan berpartisipasi dalam kegiatan tersebut. Rincian jadwal dan tempat akan kami informasikan lebih lanjut.\n\nDemikian kami sampaikan. Atas perhatian Bapak/Ibu, kami ucapkan terima kasih.",
  },
  penawaran: {
    subject: "Penawaran Kerja Sama Media & Iklan",
    body: () => "Bersama surat ini, kami dari redaksi mengajukan penawaran kerja sama pemasangan iklan dan kolaborasi program pada media kami.\n\nKami menyediakan berbagai pilihan slot iklan, paket kemitraan, serta pengembangan konten bersama yang dapat disesuaikan dengan kebutuhan promosi Bapak/Ibu. Rincian penawaran dan tarif terlampir pada proposal terpisah.\n\nKami berharap penawaran ini dapat menjadi awal kerja sama yang saling menguntungkan. Terima kasih.",
  },
  undangan: {
    subject: "Undangan Kegiatan",
    body: () => "Dengan penuh rasa hormat, kami mengundang Bapak/Ibu untuk hadir pada kegiatan yang akan kami selenggarakan:\n\nHari/Tanggal : \nWaktu : \nTempat : \nAcara : \n\nKehadiran dan dukungan Bapak/Ibu sangat berarti bagi kelancaran acara kami. Terima kasih.",
  },
  permohonan: {
    subject: "Permohonan Kerja Sama",
    body: () => "Dalam rangka pengembangan program literasi dan kebudayaan, kami mengajukan permohonan dukungan Bapak/Ibu berupa kerja sama atau bantuan yang relevan.\n\nKami melampirkan profil dan proposal kegiatan sebagai bahan pertimbangan. Atas perhatian dan persetujuan Bapak/Ibu, kami ucapkan terima kasih.",
  },
  pemberitahuan: {
    subject: "Pemberitahuan Perubahan Alamat & Kontak",
    body: () => "Dengan ini kami memberitahukan bahwa terdapat pembaruan alamat sekretariat dan kontak resmi redaksi kami.\n\nKami mohon Bapak/Ibu memperbarui data kami untuk kelancaran komunikasi dan kerja sama ke depan. Terima kasih atas perhatiannya.",
  },
  keterangan: {
    subject: "Surat Keterangan",
    body: () => "Nama : \nJabatan : \nInstansi : \n\nAdalah benar merupakan bagian dari redaksi kami dan yang bersangkutan telah melaksanakan tugas dan tanggung jawabnya dengan baik. Surat keterangan ini dibuat untuk keperluan administrasi yang bersangkutan.",
  },
  tugas: {
    subject: "Surat Tugas",
    body: () => "Nama : \nJabatan : \n\nDitugaskan untuk meliput dan mendokumentasikan kegiatan sebagai berikut:\nHari/Tanggal : \nTempat : \nKegiatan : \n\nYang bersangkutan wajib melaksanakan tugas ini dengan penuh tanggung jawab dan melaporkan hasilnya kepada redaksi.",
  },
  balasan: {
    subject: "Balasan Surat",
    body: () => "Menindaklanjuti surat Bapak/Ibu, kami menyampaikan bahwa kami menyetujui permohonan tersebut dan siap melakukan koordinasi lebih lanjut.\n\nKami menunggu informasi berikutnya terkait jadwal dan teknis pelaksanaan. Terima kasih atas kerja samanya.",
  },
};

export default function LetterEditor({ letter, brands, company, isNew, contacts = [] }: { letter: LetterForm; brands: Record<BrandKey, Brand>; company: Company; isNew?: boolean; contacts?: Contact[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState<LetterForm>(letter);
  const [error, setError] = useState("");
  const [contactId, setContactId] = useState<number | null>(null);
  const brand = brands[(form.brand as BrandKey) in brands ? (form.brand as BrandKey) : "bestari-kids"];

  const set = (patch: Partial<LetterForm>) => setForm((f) => ({ ...f, ...patch }));

  const save = () => {
    setError("");
    startTransition(async () => {
      try {
        const out = await unwrap(saveLetter({
          id: form.id,
          brand: form.brand,
          letter_date: form.letter_date,
          type: form.type,
          recipient: form.recipient,
          recipient_address: form.recipient_address,
          subject: form.subject,
          body: form.body,
          lampiran: form.lampiran,
          tembusan: form.tembusan,
          signer: form.signer,
          signer_title: form.signer_title,
        }));
        router.push(`/surat/${out.id}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal menyimpan surat.");
      }
    });
  };

  const remove = () => {
    if (!form.id) return;
    if (!window.confirm("Hapus surat ini?")) return;
    startTransition(async () => {
      await unwrap(deleteLetter(form.id!));
      router.push("/surat");
    });
  };

  const pickTemplate = () => {
    const tpl = TEMPLATES[form.type];
    if (tpl) set({ subject: tpl.subject, body: tpl.body(brand.name, company.name) });
  };

  return (
    <>
      <div className="no-print sticky top-0 z-40 flex flex-wrap items-center gap-2 border-b border-[#1f2a44]/10 bg-[#fbf7f0]/95 px-4 py-3 backdrop-blur lg:px-7">
        <Link href="/surat" className="btn btn-ghost btn-sm"><ChevronLeft className="h-4 w-4" /> Surat-Menyurat</Link>
        <p className="min-w-0 flex-1 truncate text-sm font-extrabold text-[#1f2a44]">
          {form.letter_no || "Surat baru"} {form.subject ? <span className="font-medium text-[#6b7488]">· {form.subject}</span> : null}
        </p>
        {form.id ? <button type="button" onClick={remove} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> Hapus</button> : null}
        <button type="button" onClick={save} disabled={pending} className="btn btn-brand btn-sm"><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : isNew ? "Simpan & Pratinjau" : "Simpan perubahan"}</button>
      </div>

      {error && <div className="no-print mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 lg:mx-7">{error}</div>}

      <div className="doc-grid grid flex-1 gap-0 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        {/* Form */}
        <div className="no-print border-r border-[#1f2a44]/8 p-4 lg:p-6">
          <div className="card mb-4 p-4">
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[#6b7488]">Pilih Kop Surat</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(["bestari-kids", "swara-bestari"] as BrandKey[]).map((k) => (
                <button key={k} type="button" onClick={() => set({ brand: k })} className={`rounded-xl border-2 p-3 text-left transition ${form.brand === k ? (k === "bestari-kids" ? "border-[#a63d28] bg-[#faf0eb]" : "border-[#b08736] bg-[#f7f0dd]") : "border-[#1f2a44]/10 bg-white hover:border-[#1f2a44]/25"}`}>
                  <p className={`text-sm font-extrabold ${k === "bestari-kids" ? "font-bk-display text-[#a63d28]" : "font-sb-display text-[#8e6a2a]"}`}>{brands[k].name}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#6b7488]">{brands[k].tagline}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="card mb-4 p-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Jenis surat</label>
                <select className="select" value={form.type} onChange={(e) => {
                  const tpl = TEMPLATES[e.target.value];
                  set({ type: e.target.value, subject: form.subject || tpl?.subject || "", body: form.body || (tpl ? tpl.body(brand.name, company.name) : "") });
                }}>
                  {Object.entries(LETTER_TYPES).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
                </select>
              </div>
              <div>
                <label className="label">Tanggal surat</label>
                <input type="date" className="input" value={form.letter_date} onChange={(e) => set({ letter_date: e.target.value })} />
              </div>
              <div className="col-span-2">
                <button type="button" onClick={pickTemplate} className="btn btn-outline btn-sm">
                  <Sparkles className="h-3.5 w-3.5" /> Isi contoh isi surat
                </button>
              </div>
              <div className="col-span-2">
                <label className="label">Perihal</label>
                <input className="input" value={form.subject} onChange={(e) => set({ subject: e.target.value })} placeholder="Perihal surat" />
              </div>
              <div className="col-span-2">
                <ContactPicker
                  contacts={contacts}
                  value={contactId}
                  onChange={(id) => {
                    setContactId(id);
                    const c = contacts.find((x) => x.id === id);
                    if (c) set({ recipient: c.company_name && c.company_name !== c.name ? `${c.name} — ${c.company_name}` : c.name, recipient_address: c.address || form.recipient_address });
                  }}
                  defaultType="customer"
                  noneLabel="— Pilih dari kontak / tambah baru —"
                  label="Kepada"
                  hint={contactId ? `Penerima diambil dari kontak. Anda tetap dapat mengubah teks di bawah.` : "Pilih penerima dari daftar kontak, atau tambahkan pelanggan/vendor/mitra baru."}
                  compact
                />
                <input className="input mt-1.5" value={form.recipient} onChange={(e) => set({ recipient: e.target.value })} placeholder="Nama penerima / instansi" />
              </div>
              <div className="col-span-2">
                <label className="label">Alamat penerima</label>
                <textarea className="textarea" rows={2} value={form.recipient_address} onChange={(e) => set({ recipient_address: e.target.value })} placeholder="Alamat lengkap penerima" />
              </div>
              <div className="col-span-2">
                <label className="label">Isi surat</label>
                <textarea className="textarea min-h-[220px] leading-relaxed" rows={10} value={form.body} onChange={(e) => set({ body: e.target.value })} placeholder="Tulis isi surat di sini… Gunakan baris kosong untuk memisahkan paragraf." />
              </div>
              <div>
                <label className="label">Lampiran</label>
                <input className="input" value={form.lampiran} onChange={(e) => set({ lampiran: e.target.value })} placeholder="mis. 1 berkas proposal" />
              </div>
              <div>
                <label className="label">Tembusan</label>
                <input className="input" value={form.tembusan} onChange={(e) => set({ tembusan: e.target.value })} placeholder="Opsional, pisah dengan baris baru" />
              </div>
              <div>
                <label className="label">Penandatangan (opsional)</label>
                <input className="input" value={form.signer} onChange={(e) => set({ signer: e.target.value })} placeholder={brand.signerName || "Nama"} />
              </div>
              <div>
                <label className="label">Jabatan (opsional)</label>
                <input className="input" value={form.signer_title} onChange={(e) => set({ signer_title: e.target.value })} placeholder={brand.signerTitle || "Jabatan"} />
              </div>
            </div>
          </div>
        </div>

        {/* Pratinjau langsung */}
        <div className="print-area bg-[#e9e3d6] p-3 lg:p-6">
          <div className="no-print mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#6b7488]">Pratinjau kop · {brand.name}</p>
          </div>
          <div className="sheet-zoom mx-auto w-fit">
            <LetterSheet
              brand={brand}
              company={company}
              letter={{
                letter_no: form.letter_no || "SRT/2026/—",
                brand: form.brand,
                letter_date: form.letter_date,
                type: form.type,
                recipient: form.recipient,
                recipient_address: form.recipient_address,
                subject: form.subject,
                body: form.body,
                meta: { lampiran: form.lampiran, tembusan: form.tembusan, signer: form.signer, signer_title: form.signer_title },
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
