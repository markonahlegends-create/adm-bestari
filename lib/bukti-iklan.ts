import type { BrandKey } from "./types";
import { formatRp } from "./format";

/**
 * Katalog bukti tayang iklan.
 *
 * - `SLOT_BRAND`  : seluruh slot iklan yang dijual tiap brand (10 slot per brand).
 * - `FOTO_BUKTI`  : tangkapan layar ukuran mobile (lebar 390 px) yang benar-benar
 *                   diambil dari halaman situs, beserta pemasang (mitra) yang
 *                   materinya tampil pada slot tersebut.
 *
 * Dengan data ini lampiran tagihan bisa menampilkan seluruh daftar slot sekaligus
 * memilih tangkapan layar milik mitra yang dituju pada invoice.
 */
export type SlotBrand = {
  slot: string;
  nama: string;
  posisi: string;
  ukuran: string;
  tarif: number;
  /** Kata kunci halaman, dipakai mencocokkan item tagihan seperti "Iklan Banner Beranda". */
  bagian: string;
};

export type FotoBukti = {
  src: string;
  slot: string;
  mitra: string;
  posisi: string;
  ukuran: string;
};

export const SLOT_BRAND: Record<BrandKey, SlotBrand[]> = {
  "bestari-kids": [
    { slot: "home_lead", nama: "Beranda · setelah hero", posisi: "Beranda — setelah hero (banner utama)", ukuran: "1200 × 300 px", tarif: 1500000, bagian: "beranda" },
    { slot: "home_sidebar", nama: "Beranda · sidebar", posisi: "Beranda — kolom sidebar majalah", ukuran: "600 × 600 px", tarif: 900000, bagian: "beranda" },
    { slot: "home_latest", nama: "Beranda · setelah karya terbaru", posisi: "Beranda — setelah karya & bacaan terbaru", ukuran: "1200 × 300 px", tarif: 1200000, bagian: "beranda" },
    { slot: "gallery_top", nama: "Galeri · sebelum daftar karya", posisi: "Galeri karya — sebelum daftar karya", ukuran: "1200 × 300 px", tarif: 1100000, bagian: "galeri" },
    { slot: "gallery_sidebar", nama: "Galeri · sidebar", posisi: "Galeri karya — kolom sidebar", ukuran: "600 × 600 px", tarif: 800000, bagian: "galeri" },
    { slot: "work_top", nama: "Karya peserta · pembuka", posisi: "Halaman karya peserta — pembuka", ukuran: "1000 × 400 px", tarif: 1000000, bagian: "karya" },
    { slot: "work_end", nama: "Karya peserta · sebelum interaksi", posisi: "Halaman karya peserta — sebelum interaksi", ukuran: "1000 × 400 px", tarif: 900000, bagian: "karya" },
    { slot: "editorial_middle", nama: "Artikel CMS · tengah", posisi: "Artikel CMS — jeda tengah", ukuran: "1000 × 400 px", tarif: 1000000, bagian: "artikel" },
    { slot: "sponsor_logos", nama: "Logo sponsor · beranda & artikel", posisi: "Beranda & artikel — deret logo mitra", ukuran: "480 × 200 px", tarif: 500000, bagian: "sponsor" },
    { slot: "editorial_end", nama: "Artikel CMS · akhir", posisi: "Artikel CMS — akhir artikel", ukuran: "1200 × 300 px", tarif: 950000, bagian: "artikel" },
  ],
  "swara-bestari": [
    { slot: "billboard", nama: "Billboard", posisi: "Beranda — di bawah masthead", ukuran: "970 × 250 px", tarif: 1000000, bagian: "beranda" },
    { slot: "leaderboard", nama: "Leaderboard", posisi: "Beranda — bilah atas kanal", ukuran: "728 × 90 px", tarif: 700000, bagian: "beranda" },
    { slot: "halfpage", nama: "Half Page", posisi: "Beranda — half page kolom samping", ukuran: "300 × 600 px", tarif: 650000, bagian: "beranda" },
    { slot: "square", nama: "Square", posisi: "Beranda — grid seni", ukuran: "300 × 250 px", tarif: 450000, bagian: "beranda" },
    { slot: "strip", nama: "Strip", posisi: "Beranda — bilah strip di antara rubrik", ukuran: "970 × 90 px", tarif: 400000, bagian: "beranda" },
    { slot: "skyscraper", nama: "Skyscraper", posisi: "Beranda — kolom tinggi samping", ukuran: "160 × 600 px", tarif: 500000, bagian: "beranda" },
    { slot: "native", nama: "Native “Mata Surat”", posisi: "Kanal Mata Surat — artikel bersponsor", ukuran: "Native / 100%", tarif: 1750000, bagian: "mata surat" },
    { slot: "compact", nama: "Compact Card", posisi: "Beranda — compact card grid kanal", ukuran: "320 × 220 px", tarif: 300000, bagian: "beranda" },
    { slot: "newsletter", nama: "Newsletter", posisi: "Surat Swara — surel mingguan", ukuran: "600 × 200 px", tarif: 850000, bagian: "newsletter" },
    { slot: "poster_carousel", nama: "Poster · carousel beranda", posisi: "Beranda — carousel poster setelah Kronik", ukuran: "928 × 1009 px", tarif: 0, bagian: "poster" },
  ],
};

export const FOTO_BUKTI: Record<BrandKey, FotoBukti[]> = {
  "bestari-kids": [
    { src: "/bukti-iklan/kids-home-lead.jpg", slot: "home_lead", mitra: "Fadil Labs", posisi: "Beranda — setelah hero", ukuran: "1200 × 300 px" },
    { src: "/bukti-iklan/kids-home-sidebar.jpg", slot: "home_sidebar", mitra: "Repoeblik Karikatoer", posisi: "Beranda — kolom sidebar majalah", ukuran: "600 × 600 px" },
    { src: "/bukti-iklan/kids-home-latest.jpg", slot: "home_latest", mitra: "Studio Seni", posisi: "Beranda — setelah karya & bacaan terbaru", ukuran: "1200 × 300 px" },
  ],
  "swara-bestari": [
    { src: "/bukti-iklan/swara-billboard.jpg", slot: "billboard", mitra: "Fadil Labs", posisi: "Beranda — di bawah masthead", ukuran: "970 × 250 px" },
    { src: "/bukti-iklan/swara-halfpage.jpg", slot: "halfpage", mitra: "Repoeblik Karikatoer", posisi: "Beranda — half page kolom samping", ukuran: "300 × 600 px" },
    { src: "/bukti-iklan/swara-square.jpg", slot: "square", mitra: "Cilegon Enggih", posisi: "Beranda — grid seni", ukuran: "300 × 250 px" },
    { src: "/bukti-iklan/swara-compact.jpg", slot: "compact", mitra: "Studio Seni", posisi: "Beranda — compact card grid kanal", ukuran: "320 × 220 px" },
    { src: "/bukti-iklan/swara-poster-nur-irwantoro.jpg", slot: "poster_carousel", mitra: "Nur Irwantoro, MPd", posisi: "Beranda — carousel poster setelah Kronik", ukuran: "928 × 1009 px" },
    { src: "/bukti-iklan/swara-poster-cilegon-enggih.jpg", slot: "poster_carousel", mitra: "Cilegon Enggih", posisi: "Beranda — carousel poster setelah Kronik", ukuran: "928 × 1009 px" },
  ],
};

export function brandKeyOf(key: string | undefined | null): BrandKey {
  return key === "swara-bestari" ? "swara-bestari" : "bestari-kids";
}

export function slotList(brand: string | undefined | null): SlotBrand[] {
  return SLOT_BRAND[brandKeyOf(brand)];
}

export function fotoList(brand: string | undefined | null): FotoBukti[] {
  return FOTO_BUKTI[brandKeyOf(brand)];
}

/** Normalisasi nama mitra: huruf kecil, tanpa gelar/atribut, satu spasi. */
export function namaMitra(value: string | undefined | null): string {
  return (value ?? "")
    .toLowerCase()
    .replace(/\b(dr|ir|h|hj|m\.?pd|s\.?pd|mm|m\.?m|sh|se|st|mpd|m\.?si|bendahara|ketua|dpc|dpp|partai)\b\.?/g, " ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Cocokkan nama mitra pada dokumen dengan pemasang pada tangkapan layar. */
export function samaMitra(a: string | undefined | null, b: string | undefined | null): boolean {
  const x = namaMitra(a);
  const y = namaMitra(b);
  if (!x || !y) return false;
  if (x === y) return true;
  if (x.length >= 5 && (y.includes(x) || x.includes(y))) return true;
  const tx = x.split(" ").filter((t) => t.length > 2);
  const ty = y.split(" ").filter((t) => t.length > 2);
  if (!tx.length || !ty.length) return false;
  const cocok = tx.filter((t) => ty.includes(t)).length;
  return cocok >= Math.min(2, Math.min(tx.length, ty.length));
}

/** Tangkapan layar milik mitra tertentu (mis. Nur Irwanto → poster miliknya). */
export function fotoMitra(brand: string | undefined | null, mitra: string | undefined | null): FotoBukti[] {
  return fotoList(brand).filter((foto) => samaMitra(foto.mitra, mitra));
}

/** Slot yang tersirat dari item tagihan (hasil picker slot iklan / teks bebas). */
export function slotDariItem(brand: string | undefined | null, descriptions: string[]): string[] {
  const text = descriptions.join(" \n ").toLowerCase();
  if (!text.trim()) return [];
  const iklan = /iklan|banner|sponsor|slot|poster|tayang/.test(text);
  const out: string[] = [];
  for (const slot of slotList(brand)) {
    const kunci = [slot.nama, slot.slot.replace(/_/g, " "), slot.ukuran.replace(/\s/g, "")]
      .map((k) => k.toLowerCase())
      .filter((k) => k.length >= 4);
    const cocokNama = kunci.some((k) => text.includes(k));
    const cocokBagian = iklan && slot.bagian.length >= 4 && text.includes(slot.bagian);
    if (cocokNama || cocokBagian) out.push(slot.slot);
  }
  return out;
}

/**
 * Pilih tangkapan layar yang dipakai lampiran.
 * 1) foto milik mitra yang dituju; 2) bila belum ada, foto pada slot yang ditagihkan.
 */
export function pilihBukti(brand: string | undefined | null, mitra: string | undefined | null, billedSlots: string[] = []): FotoBukti[] {
  const milikMitra = fotoMitra(brand, mitra);
  if (milikMitra.length) return milikMitra;
  if (billedSlots.length) {
    const padaSlot = fotoList(brand).filter((f) => billedSlots.includes(f.slot));
    if (padaSlot.length) return padaSlot;
  }
  return [];
}

/** Apakah item dokumen memang menyangkut iklan (banner/sponsor/slot/poster). */
export function adaIklan(descriptions: string[]): boolean {
  return /iklan|banner|sponsor|slot|poster|tayang/i.test(descriptions.join(" "));
}

export function labelSlot(brand: string | undefined | null, slot: string): string {
  return slotList(brand).find((s) => s.slot === slot)?.nama ?? slot;
}

export function labelTarif(tarif: number): string {
  return tarif > 0 ? `${formatRp(tarif)} / bulan` : "Kesepakatan";
}

/** Baris tabel lampiran: seluruh slot brand + status bukti untuk mitra yang dituju. */
export type BarisSlot = SlotBrand & { foto?: FotoBukti; milikMitra: boolean };

export function barisSlot(brand: string | undefined | null, mitra: string | undefined | null): BarisSlot[] {
  const fotos = fotoList(brand);
  return slotList(brand).map((slot) => {
    const foto = fotos.find((f) => f.slot === slot.slot);
    return { ...slot, foto, milikMitra: Boolean(foto && samaMitra(foto.mitra, mitra)) };
  });
}
