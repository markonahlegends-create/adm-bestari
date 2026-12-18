import type { BrandKey } from "./types";
import { formatRp } from "./format";
import { slotList, type SlotBrand } from "./bukti-iklan";

/**
 * FORMAT BAKU PENAWARAN NATARU — PAKET IKLAN 3 IN 1
 *
 * Seluruh teks di bawah ini disalin apa adanya dari naskah baku
 * “Swara Bestari — Paket Iklan 3 In 1 (Nataru • Ramadan • Idulfitri)”.
 * Jangan mengubah kalimat, angka tayang, atau butir bonusnya: naskah ini
 * dipakai sebagai template tetap penawaran. Yang diisi otomatis hanya
 * nomor surat, tujuan (data pelanggan terpilih), tanggal, dan kontak.
 */

export const NATARU_HARGA_BAKU = 1_500_000;

export const NATARU_TEMPLATE = {
  judul: "PENAWARAN KERJA SAMA PUBLIKASI",
  paket: "PAKET IKLAN 3 IN 1",
  momen: ["NATARU", "RAMADAN", "IDULFITRI"],
  pembuka:
    "Menyambut momentum Natal dan Tahun Baru, Ramadan, serta Idulfitri, Swara Bestari menghadirkan paket publikasi terpadu agar pesan dan identitas instansi/perusahaan menjangkau masyarakat melalui media online dan kanal digital.",
  rincian: {
    jenis: {
      no: "01",
      judul: "JENIS IKLAN",
      butir: [
        "Ucapan Selamat Natal & Tahun Baru",
        "Ucapan Selamat Menunaikan Ibadah Puasa",
        "Ucapan Selamat Hari Raya Idulfitri",
      ],
    },
    durasi: {
      no: "02",
      judul: "DURASI & FREKUENSI",
      utama: "30 KALI TAYANG",
      satuan: "untuk setiap jenis iklan / 1 bulan",
      total: "TOTAL 90 KALI TAYANG",
    },
    bonus: {
      no: "03",
      judul: "BONUS PUBLIKASI",
      butir: [
        { judul: "FREE 1 IKLAN TAMBAHAN", teks: "Promosi, program, atau sosialisasi. Durasi tayang 1 bulan." },
        { judul: "FREE 5 MATERI PUBLIKASI", teks: "Dukungan rilis kegiatan dan informasi, maksimal 5 materi selama periode paket." },
        { judul: "TERHUBUNG KE KANAL KLIEN", teks: "Iklan dapat ditautkan ke akun media sosial atau WhatsApp pemasang." },
      ],
    },
  },
  investasi: {
    judul: "INVESTASI KERJA SAMA",
    label: "HARGA PAKET 3 IN 1",
    harga: NATARU_HARGA_BAKU,
    allIn: "ALL IN",
    bonus: { jumlah: "3 FASILITAS", catatan: "TANPA BIAYA TAMBAHAN" },
  },
  penutup: (mitra: string) =>
    `Kami berharap penawaran ini menjadi awal kerja sama publikasi yang baik antara Swara Bestari dan ${mitra}. Untuk informasi teknis materi serta jadwal penayangan, silakan menghubungi kontak kami. Atas perhatian dan kesempatan kerja sama, kami ucapkan terima kasih.`,
  motto: "Ruang publikasi untuk pesan dan karya yang bermakna",
} as const;

/** Satu juta lima ratus ribu rupiah — terbilang baku paket 3 in 1. */
export const NATARU_HARGA_KATA = "Satu juta lima ratus ribu rupiah";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/**
 * Nomor surat penawaran otomatis.
 *
 * Angka urut diambil dari nomor dokumen internal yang sudah dibuat sistem
 * (mis. PNW-2026-0007 → 007), bulan diambil dari tanggal dokumen, dan kode
 * penerbit mengikuti brand: SB (Swara Bestari) atau BK (Bestari Kids).
 * Contoh: 007/SB/XII/2026.
 */
export function nomorPenawaran(docNo: string | undefined | null, docDate?: string | null, brand?: string | null): string {
  const kode = brand === "swara-bestari" || !brand ? "SB" : "BK";
  const tanggal = (docDate || "").slice(0, 10);
  const bulan = tanggal.length >= 7 ? Number(tanggal.slice(5, 7)) : new Date().getMonth() + 1;
  const tahun = tanggal.length >= 4 ? tanggal.slice(0, 4) : new Date().toISOString().slice(0, 4);
  const m = String(docNo || "").match(/(\d+)\s*$/);
  const urut = m ? String(Number(m[1])).padStart(3, "0") : "…";
  return `${urut}/${kode}/${ROMAN[(bulan || 1) - 1] ?? "…"}/${tahun}`;
}

/** Nama instansi tujuan penawaran: pakai nama perusahaan bila ada, jika tidak nama kontak. */
export function tujuanPenawaran(contact?: { name?: string | null; company_name?: string | null } | null): string {
  const instansi = (contact?.company_name || "").trim();
  const nama = (contact?.name || "").trim();
  if (instansi && nama && instansi.toLowerCase() !== nama.toLowerCase()) return `${instansi}`;
  return instansi || nama || "[Nama Instansi/Perusahaan]";
}

/** Tangkapan layar posisi setiap slot iklan (diambil dari tampilan ponsel 390 px). */
export type TangkapanSlot = SlotBrand & { src?: string; catatan?: string };

const TANGKAPAN: Record<BrandKey, Record<string, string>> = {
  "swara-bestari": {
    billboard: "/bukti-iklan/slot/swara-billboard.jpg",
    leaderboard: "/bukti-iklan/slot/swara-leaderboard.jpg",
    halfpage: "/bukti-iklan/slot/swara-halfpage.jpg",
    square: "/bukti-iklan/slot/swara-square.jpg",
    strip: "/bukti-iklan/slot/swara-strip.jpg",
    skyscraper: "/bukti-iklan/slot/swara-skyscraper.jpg",
    native: "/bukti-iklan/slot/swara-native.jpg",
    compact: "/bukti-iklan/slot/swara-compact.jpg",
    poster_carousel: "/bukti-iklan/slot/swara-poster-1.jpg",
  },
  "bestari-kids": {
    home_lead: "/bukti-iklan/slot/kids-home_lead.jpg",
    home_sidebar: "/bukti-iklan/slot/kids-home_sidebar.jpg",
    home_latest: "/bukti-iklan/slot/kids-home_latest.jpg",
    gallery_top: "/bukti-iklan/slot/kids-gallery_top.jpg",
    gallery_sidebar: "/bukti-iklan/slot/kids-gallery_sidebar.jpg",
    sponsor_logos: "/bukti-iklan/slot/kids-sponsor_logos.jpg",
  },
};

/** Slot tambahan (bila ada contoh materi lain) — dipakai agar lembar tidak melebihi A4. */
const TANGKAPAN_TAMBAHAN: Record<BrandKey, Record<string, { src: string; catatan: string }[]>> = {
  "swara-bestari": {},
  "bestari-kids": {},
};

/** Seluruh slot brand + tangkapan layarnya (urut sesuai katalog slot). */
export function tangkapanSlot(brand: string | undefined | null): TangkapanSlot[] {
  const key: BrandKey = brand === "swara-bestari" ? "swara-bestari" : "bestari-kids";
  const peta = TANGKAPAN[key];
  const out: TangkapanSlot[] = [];
  for (const slot of slotList(key)) {
    const src = peta[slot.slot];
    out.push({
      ...slot,
      src,
      catatan: src ? undefined : "Tayang pada surel mingguan Surat Swara — tidak ada posisi di situs.",
    });
    for (const extra of TANGKAPAN_TAMBAHAN[key][slot.slot] ?? []) {
      out.push({ ...slot, src: extra.src, catatan: extra.catatan });
    }
  }
  return out;
}

/** Slot yang tidak punya tangkapan layar situs (mis. newsletter). */
export function slotTanpaTangkapan(brand: string | undefined | null): TangkapanSlot[] {
  return tangkapanSlot(brand).filter((s) => !s.src);
}

export function labelInvestasi(harga: number): string {
  return `${formatRp(harga)}`;
}
