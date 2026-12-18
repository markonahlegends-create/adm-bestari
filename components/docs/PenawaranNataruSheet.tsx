import type { Brand, Company } from "@/lib/types";
import { Kop, SignatureBlock } from "./Kop";
import { Footer } from "./Footer";
import { formatDate } from "@/lib/format";
import { NATARU_TEMPLATE, NATARU_HARGA_KATA, tangkapanSlot, type TangkapanSlot } from "@/lib/penawaran-nataru";

type Kontak = { name?: string | null; company_name?: string | null; address?: string | null; city?: string | null; email?: string | null; phone?: string | null } | null | undefined;

function palet(brand: Brand) {
  const isKids = brand.key !== "swara-bestari";
  return {
    isKids,
    ink: isKids ? "#1f2a44" : "#14120f",
    accent: isKids ? "#a63d28" : "#7d5c22",
    emas: isKids ? "#c9a08f" : "#b08736",
    line: isKids ? "#d9cfbd" : "#c9b88e",
    paper: isKids ? "#fbf7f0" : "#f4efe4",
    soft: isKids ? "#fffdf8" : "#fbf8f1",
    redup: "#5b6478",
  };
}

/**
 * SURAT PENAWARAN NATARU — format baku PAKET IKLAN 3 IN 1.
 *
 * Yang diisi otomatis: nomor surat, tanggal, tujuan (data pelanggan terpilih),
 * serta kontak/email penanggung jawab. Seluruh kalimat penawaran memakai
 * naskah baku dari `lib/penawaran-nataru.ts`.
 */
export function NataruLetterSheet({
  brand,
  company,
  contact,
  nomor,
  docNo,
  docDate,
  harga,
  kontak,
  email,
  lampiran = 2,
}: {
  brand: Brand;
  company: Company;
  contact: Kontak;
  nomor: string;
  docNo?: string;
  docDate: string;
  harga: number;
  kontak?: string;
  email?: string;
  lampiran?: number;
}) {
  const c = palet(brand);
  const t = NATARU_TEMPLATE;
  const instansi = (contact?.company_name || "").trim() || (contact?.name || "").trim() || "[Nama Instansi/Perusahaan]";
  const upNama = (contact?.name || "").trim();
  // Alamat tujuan: gabungkan alamat & kota tanpa pengulangan (mis. "Cilegon" dua kali).
  const alamat = Array.from(
    new Set([(contact?.address || "").trim(), (contact?.city || "").trim()].filter(Boolean)),
  ).join(", ");
  const penandatangan = /redaksi|bestari|kids|media/i.test(brand.signerName || "") ? "Indra Kusumah" : brand.signerName;
  const jabatan = (brand.signerTitle || "").trim() || "Pemimpin Redaksi";
  const display = c.isKids ? "font-bk-display" : "font-sb-display";
  const body = c.isKids ? "" : "font-sb-body";

  return (
    <article className="sheet" style={{ background: c.paper }}>
      {!c.isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} compact />

      <div className={`relative ${body} px-9 pb-7 pt-4`} style={{ color: c.ink }}>
        {/* Judul penawaran */}
        <div className="text-center">
          <div className="mx-auto flex w-fit items-center gap-2 text-[8px] font-extrabold uppercase tracking-[0.34em]" style={{ color: c.emas }}>
            {t.momen.map((m, i) => (
              <span key={m} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">•</span>}
                {m}
              </span>
            ))}
          </div>
          <h2 className={`mt-1.5 ${display} text-[15px] font-semibold uppercase leading-none tracking-[0.16em]`} style={{ color: c.ink }}>
            {t.judul}
          </h2>
          <p className={`mt-1 ${display} text-[30px] font-semibold uppercase leading-none tracking-[0.06em]`} style={{ color: c.accent }}>
            {t.paket}
          </p>
          <div className="mx-auto mt-2 flex items-center justify-center gap-2" aria-hidden="true">
            <span className="h-px w-16" style={{ background: c.emas }} />
            <svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 0 L10 5 L5 10 L0 5 Z" fill={c.emas} /></svg>
            <span className="h-px w-16" style={{ background: c.emas }} />
          </div>
        </div>

        {/* Nomor & tujuan */}
        <div className="mt-3 flex items-start justify-between gap-4">
          <div className="min-w-0 text-[9.5px] leading-[1.65]">
            <p>
              <span style={{ color: c.redup }}>Nomor: </span>
              <span className="font-bold tracking-wide">{nomor}</span>
            </p>
            <p>
              <span style={{ color: c.redup }}>Lampiran: </span>
              <span className="font-semibold">{lampiran} berkas</span>
              <span style={{ color: c.redup }}> · bukti tayang &amp; tangkapan layar slot iklan</span>
            </p>
            {docNo && <p className="text-[8.5px]" style={{ color: c.redup }}>Ref. internal {docNo}</p>}
          </div>
          <div className="shrink-0 text-right text-[9.5px] leading-[1.65]">
            <p style={{ color: c.redup }}>{company.city || "Cilegon"}, {formatDate(docDate)}</p>
          </div>
        </div>

        <div className="mt-3 text-[10px] leading-[1.6]">
          <p style={{ color: c.redup }}>Kepada Yth.</p>
          <p className={`${display} text-[12.5px] font-semibold leading-tight`} style={{ color: c.accent }}>
            {instansi}
          </p>
          {upNama && upNama.toLowerCase() !== instansi.toLowerCase() && <p className="font-semibold">{upNama}</p>}
          {alamat && <p className="text-[9px]">{alamat}</p>}
          <p className="text-[9px]" style={{ color: c.redup }}>Di tempat</p>
        </div>

        <p className="mt-3 text-[9.5px] leading-[1.6]">Dengan hormat,</p>
        <p className="mt-1 text-justify text-[9.5px] leading-[1.65]">{t.pembuka}</p>

        {/* RINCIAN PAKET */}
        <div className="mt-3 flex items-center gap-2">
          <span className={`${display} text-[10px] font-semibold uppercase tracking-[0.24em]`} style={{ color: c.accent }}>
            Rincian Paket
          </span>
          <span className="h-px flex-1" style={{ background: c.line }} />
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          {/* 01 jenis iklan */}
          <div className="rounded-md border p-2.5" style={{ borderColor: c.line, background: c.soft }}>
            <p className="flex items-baseline gap-1.5">
              <span className={`${display} text-[16px] font-semibold leading-none`} style={{ color: c.emas }}>{t.rincian.jenis.no}</span>
              <span className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: c.ink }}>{t.rincian.jenis.judul}</span>
            </p>
            <ol className="mt-1.5 space-y-1">
              {t.rincian.jenis.butir.map((b, i) => (
                <li key={b} className="flex gap-1.5 text-[9px] leading-snug">
                  <span className="font-bold tabular-nums" style={{ color: c.accent }}>{String(i + 1).padStart(2, "0")}</span>
                  <span>{b}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* 02 durasi */}
          <div className="rounded-md border p-2.5" style={{ borderColor: c.line, background: c.soft }}>
            <p className="flex items-baseline gap-1.5">
              <span className={`${display} text-[16px] font-semibold leading-none`} style={{ color: c.emas }}>{t.rincian.durasi.no}</span>
              <span className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: c.ink }}>{t.rincian.durasi.judul}</span>
            </p>
            <p className={`${display} mt-1.5 text-[17px] font-semibold uppercase leading-none`} style={{ color: c.accent }}>
              {t.rincian.durasi.utama}
            </p>
            <p className="mt-0.5 text-[8.5px]" style={{ color: c.redup }}>{t.rincian.durasi.satuan}</p>
            <p className="mt-1.5 inline-block rounded px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.12em]" style={{ background: c.accent, color: c.soft }}>
              {t.rincian.durasi.total}
            </p>
          </div>
        </div>

        {/* Investasi */}
        <div className="mt-2 overflow-hidden rounded-md border" style={{ borderColor: c.accent }}>
          <div className="flex items-center px-2.5 py-1 text-[7.5px] font-extrabold uppercase tracking-[0.22em]" style={{ background: c.accent, color: c.soft }}>
            {t.investasi.judul}
          </div>
          <div className="flex items-end justify-between gap-3 px-2.5 py-2" style={{ background: c.soft }}>
            <div>
              <p className="text-[8px] font-bold uppercase tracking-[0.14em]" style={{ color: c.redup }}>{t.investasi.label}</p>
              <p className={`${display} text-[26px] font-semibold leading-none`} style={{ color: c.accent }}>
                Rp{harga.toLocaleString("id-ID")}
              </p>
              <p className="mt-0.5 text-[8.5px] italic" style={{ color: c.redup }}>({NATARU_HARGA_KATA})</p>
            </div>
            <div className="text-right">
              <p className="inline-block rounded px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.16em]" style={{ background: c.ink, color: c.soft }}>
                {t.investasi.allIn}
              </p>
              <p className="mt-1 text-[8.5px] font-bold uppercase tracking-[0.1em]" style={{ color: c.accent }}>Bonus</p>
              <p className={`${display} text-[15px] font-semibold uppercase leading-none`} style={{ color: c.ink }}>{t.investasi.bonus.jumlah}</p>
              <p className="text-[7.5px] uppercase tracking-[0.12em]" style={{ color: c.redup }}>{t.investasi.bonus.catatan}</p>
            </div>
          </div>
        </div>

        {/* 03 bonus publikasi */}
        <div className="mt-2 rounded-md border p-2.5" style={{ borderColor: c.line, background: c.soft }}>
          <p className="flex items-baseline gap-1.5">
            <span className={`${display} text-[16px] font-semibold leading-none`} style={{ color: c.emas }}>{t.rincian.bonus.no}</span>
            <span className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: c.ink }}>{t.rincian.bonus.judul}</span>
          </p>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {t.rincian.bonus.butir.map((b) => (
              <div key={b.judul} className="border-l pl-2" style={{ borderColor: c.emas }}>
                <p className="text-[8.5px] font-extrabold uppercase leading-snug tracking-[0.06em]" style={{ color: c.accent }}>{b.judul}</p>
                <p className="mt-0.5 text-[8px] leading-snug" style={{ color: c.redup }}>{b.teks}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-3 text-justify text-[9.5px] leading-[1.65]">{t.penutup(instansi)}</p>

        {/* Kontak & tanda tangan */}
        <div className="mt-3 flex items-end justify-between gap-6">
          <div className="text-[9px] leading-[1.6]">
            <p><span style={{ color: c.redup }}>Kontak: </span><span className="font-semibold">{kontak || company.phone || "……………………"}</span></p>
            <p><span style={{ color: c.redup }}>Email: </span><span className="font-semibold">{email || company.email || "……………………"}</span></p>
            {(brand.website || company.website) && (
              <p>
                <span style={{ color: c.redup }}>Situs: </span>
                <span className="font-semibold">{(brand.website || company.website).replace(/^https?:\/\//, "")}</span>
              </p>
            )}
          </div>
          <div className="text-center">
            <p className="text-[9px]">Hormat kami,</p>
            <p className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: c.accent }}>{brand.name}</p>
            <SignatureBlock brand={brand} signerName={penandatangan} signerTitle={jabatan} compact />
          </div>
        </div>
      </div>

      <Footer brand={brand} company={company} />
    </article>
  );
}

/**
 * LAMPIRAN — tangkapan layar SELURUH slot iklan pada tampilan ponsel.
 * Dipakai khusus penawaran Nataru; lembar bukti tayang (LampiranSheet) tetap
 * dipakai apa adanya sebagai lampiran pertama.
 */
export function SlotCaptureSheet({
  brand,
  company,
  nomor,
  docDate,
  page = 1,
  pages = 1,
}: {
  brand: Brand;
  company: Company;
  nomor: string;
  docDate: string;
  page?: number;
  pages?: number;
}) {
  const c = palet(brand);
  const slots = tangkapanSlot(brand.key);
  const denganFoto = slots.filter((s) => s.src);
  const tanpaFoto = slots.filter((s) => !s.src);
  const host = (brand.website || "").replace(/^https?:\/\//, "");

  return (
    <article className="sheet" style={{ background: c.paper }}>
      {!c.isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} compact />
      <div className={`relative ${c.isKids ? "" : "font-sb-body"} px-8 pb-8 pt-4`} style={{ color: c.ink }}>
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.24em]" style={{ color: c.redup }}>
              Lampiran {page > 1 || pages > 1 ? `${page}/${pages}` : "2"} · Tangkapan layar slot iklan
            </p>
            <h2 className={`mt-1 ${c.isKids ? "font-bk-display" : "font-sb-display"} text-[21px] font-semibold uppercase leading-none tracking-[0.05em]`} style={{ color: c.accent }}>
              Seluruh Slot Iklan
            </h2>
            <p className="mt-1 text-[9.5px]" style={{ color: c.redup }}>
              Posisi {brand.name} pada tampilan ponsel (lebar 390 px) — bukan ilustrasi.
            </p>
          </div>
          <div className="shrink-0 text-right text-[10px] leading-relaxed">
            <p><span style={{ color: c.redup }}>Penawaran: </span><span className="font-bold">{nomor}</span></p>
            <p><span style={{ color: c.redup }}>Tanggal: </span>{formatDate(docDate)}</p>
            {host && <p><span style={{ color: c.redup }}>Situs: </span>{host}</p>}
            <p><span style={{ color: c.redup }}>Slot tercatat: </span><span className="font-bold">{slots.length} posisi</span></p>
          </div>
        </div>

        <div className="mt-2 h-px w-full" style={{ background: c.line }} />

        <div style={{ columnCount: 3, columnGap: 7 }}>
          {denganFoto.map((s, i) => (
            <figure key={`${s.src}-${i}`} className="mb-1.5 break-inside-avoid">
              <div className="overflow-hidden rounded border bg-white" style={{ borderColor: c.line }}>
                <div className="flex items-center justify-between gap-1 px-1 py-[2px] text-[6px] font-extrabold uppercase tracking-[0.08em]" style={{ background: c.accent, color: c.soft }}>
                  <span className="truncate">{String(i + 1).padStart(2, "0")} · {s.nama}</span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={`Slot ${s.nama} — ${s.posisi}`} className="block w-full" />
                <div className="flex items-baseline justify-between gap-1 px-1 py-[2px]">
                  <p className="min-w-0 flex-1 text-[6px] font-semibold uppercase leading-snug tracking-[0.05em]" style={{ color: c.redup }}>
                    {s.posisi}
                  </p>
                  <p className="shrink-0 text-[6px] font-bold tabular-nums" style={{ color: c.accent }}>{s.ukuran}</p>
                </div>
              </div>
            </figure>
          ))}
        </div>

        {(tanpaFoto.length > 0 || denganFoto.length === 0) && (
          <div className="mt-1 rounded-md border border-dashed px-2.5 py-1 text-[7.5px] leading-snug" style={{ borderColor: c.line, color: c.redup }}>
            {tanpaFoto.some((s) => s.slot === "newsletter") && (
              <p>
                <span className="font-bold" style={{ color: c.accent }}>Newsletter: </span>
                tayang pada surel mingguan Surat Swara sehingga tidak memiliki posisi di situs.
              </p>
            )}
            {tanpaFoto.filter((s) => s.slot !== "newsletter").length > 0 && (
              <p>
                <span className="font-bold" style={{ color: c.accent }}>
                  {tanpaFoto.filter((s) => s.slot !== "newsletter").map((s) => s.nama).join(", ")}:{" "}
                </span>
                posisi belum memiliki tangkapan layar — bukti dapat dilengkapi atas permintaan.
              </p>
            )}
          </div>
        )}

        <p className="mt-1.5 text-[7.5px] italic leading-snug" style={{ color: c.redup }}>
          Seluruh slot di atas tercantum pada tabel lampiran bukti tayang (Lampiran 1). Tangkapan layar diambil dari {host || brand.website} pada
          tampilan ponsel; posisi iklan dapat berubah bila halaman diperbarui.
        </p>
      </div>
      <Footer brand={brand} company={company} />
    </article>
  );
}

export type { TangkapanSlot };
