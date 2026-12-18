// ═══════════════════════════════════════════════════════════════
//  PAKET MOMEN / MUSIMAN — paket iklan bertema momen besar
//  (Nataru, Ramadan–Idul Fitri, HUT RI, Hari Anak, Hari Guru, wisuda, dll.)
//  Termasuk format baku "PAKET IKLAN 3 IN 1" (A–D) yang ditampilkan
//  sebagai halaman khusus pada proposal penawaran.
// ═══════════════════════════════════════════════════════════════

import type { BrandKey } from "./types";

export interface MomentDetail {
  heading: string;
  subheading?: string;
  /** A. Jenis iklan paket */
  jenis: string[];
  /** B. Durasi tayang */
  durasi: string[];
  /** C. Harga (teks verbatim, mis. "Rp2.000.000 (all in)") */
  harga: string;
  /** D. Bonus */
  bonus: string[];
}

export interface MomentPackageSeed {
  brand: BrandKey;
  name: string;
  tier: string;
  price: number;
  period: string;
  description: string;
  items: string[];
  tax_rate: number;
  sort: number;
  detail: MomentDetail;
}

// ── Format verbatim PAKET IKLAN 3 IN 1 ───────────────────────
const TIGA_IN_SATU_DETAIL: MomentDetail = {
  heading: "PAKET IKLAN 3 IN 1",
  subheading: "PENAWARAN PAKET IKLAN NATARU DAN IDUL FITRI",
  jenis: [
    "Iklan ucapan selamat merayakan natal dan tahun baru",
    "Iklan ucapan selamat menunaikan ibadah puasa",
    "Iklan ucapan selamat merayakan idul Fitri",
  ],
  durasi: ["Masing-masing jenis iklan mendapat jam tayang 30 kali tayang (satu bulan)."],
  harga: "Rp2.000.000 (all in)",
  bonus: [
    "Free 1 iklan promo/program/sosialisasi selama 1 bulan tayang",
    "Free support publikasi, rilis kegiatan, dll, maksimal 5 materi publikasi selama durasi program",
    "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
  ],
};

const TIGA_IN_SATU_ITEMS = [
  "3 jenis iklan ucapan: Natal & Tahun Baru, Puasa, Idul Fitri",
  "Masing-masing jenis iklan 30 kali tayang (1 bulan)",
  "Free 1 iklan promo/program/sosialisasi 1 bulan tayang",
  "Free publikasi rilis kegiatan maks. 5 materi",
  "Iklan tertaut ke akun media sosial/WhatsApp pemasang",
];

export const MOMENT_PACKAGES: MomentPackageSeed[] = [
  // ── SWARA BESTARI ──────────────────────────────────────────
  {
    brand: "swara-bestari",
    name: "PAKET IKLAN 3 IN 1",
    tier: "Paket Momen · Nataru & Idul Fitri",
    price: 2_000_000,
    period: "/ paket (3 momen)",
    description: "Paket iklan ucapan Natal–Tahun Baru, Puasa, dan Idul Fitri dalam satu penawaran.",
    items: TIGA_IN_SATU_ITEMS,
    tax_rate: 0,
    sort: 10,
    detail: TIGA_IN_SATU_DETAIL,
  },
  {
    brand: "swara-bestari",
    name: "Lentera Ramadan",
    tier: "Paket Momen · Ramadan & Lebaran",
    price: 1_500_000,
    period: "/ paket",
    description: "Paket iklan ucapan puasa dan Idul Fitri bersama pembaca setia Swara Bestari.",
    items: [
      "Banner ucapan selamat menunaikan ibadah puasa",
      "Banner ucapan selamat Idul Fitri",
      "1× konten native “Mata Surat” bertema Ramadan",
      "Free publikasi rilis kegiatan maks. 3 materi",
      "Iklan tertaut ke media sosial/WhatsApp pemasang",
    ],
    tax_rate: 0,
    sort: 11,
    detail: {
      heading: "LENTERA RAMADAN",
      subheading: "PAKET IKLAN RAMADAN DAN LEBARAN",
      jenis: [
        "Iklan ucapan selamat menunaikan ibadah puasa",
        "Iklan ucapan selamat merayakan idul Fitri",
        "Konten native “Mata Surat” bertema Ramadan (1 artikel)",
      ],
      durasi: ["Masing-masing banner mendapat 30 kali tayang (satu bulan).", "Konten native tayang 1 edisi selama program."],
      harga: "Rp1.500.000 (all in)",
      bonus: [
        "Free support publikasi rilis kegiatan maksimal 3 materi",
        "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
        "Laporan tayang dan impresi selama program",
      ],
    },
  },
  {
    brand: "swara-bestari",
    name: "Pesta Rakyat HUT RI",
    tier: "Paket Momen · Agustusan",
    price: 1_800_000,
    period: "/ paket",
    description: "Paket iklan kemerdekaan untuk instansi, komunitas, dan sponsor kegiatan 17-an.",
    items: [
      "Iklan ucapan Dirgahayu HUT Kemerdekaan RI",
      "Banner lomba & kegiatan 17-an",
      "Liputan/rilis kegiatan mitra (1 materi)",
      "Free publikasi maks. 5 materi selama Agustus",
      "Iklan tertaut ke media sosial/WhatsApp pemasang",
    ],
    tax_rate: 0,
    sort: 12,
    detail: {
      heading: "PESTA RAKYAT HUT RI",
      subheading: "PAKET IKLAN KEMERDEKAAN REPUBLIK INDONESIA",
      jenis: [
        "Iklan ucapan selamat HUT Kemerdekaan RI (17 Agustus)",
        "Iklan/banner lomba dan kegiatan 17-an",
        "Rilis liputan kegiatan mitra (1 materi)",
      ],
      durasi: ["Masing-masing jenis iklan mendapat 30 kali tayang (satu bulan, Agustus)."],
      harga: "Rp1.800.000 (all in)",
      bonus: [
        "Free support publikasi rilis kegiatan maksimal 5 materi selama Agustus",
        "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
        "Laporan tayang dan impresi selama program",
      ],
    },
  },
  {
    brand: "swara-bestari",
    name: "Candra Budaya",
    tier: "Paket Momen · Festival & Pameran",
    price: 2_500_000,
    period: "/ paket",
    description: "Paket pendamping festival, pameran seni, dan agenda kebudayaan mitra.",
    items: [
      "Iklan ucapan selamat festival/pameran",
      "Banner pameran karya di beranda & artikel",
      "1× liputan native “Mata Surat”",
      "Free publikasi maks. 5 materi selama program",
      "Iklan tertaut ke media sosial/WhatsApp pemasang",
    ],
    tax_rate: 0,
    sort: 13,
    detail: {
      heading: "CANDRA BUDAYA",
      subheading: "PAKET IKLAN FESTIVAL DAN PAMERAN SENI",
      jenis: [
        "Iklan ucapan selamat menyelenggarakan festival/pameran",
        "Banner pendamping agenda kebudayaan di beranda dan artikel",
        "Liputan native “Mata Surat” untuk agenda mitra (1 artikel)",
      ],
      durasi: ["Banner tayang 30 kali (satu bulan) selama masa program.", "Liputan native tayang 1 edisi."],
      harga: "Rp2.500.000 (all in)",
      bonus: [
        "Free support publikasi rilis kegiatan maksimal 5 materi selama durasi program",
        "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
        "Dokumentasi liputan untuk arsip mitra",
      ],
    },
  },

  // ── BESTARI KIDS ───────────────────────────────────────────
  {
    brand: "bestari-kids",
    name: "PAKET IKLAN 3 IN 1",
    tier: "Paket Momen · Nataru & Idul Fitri",
    price: 2_000_000,
    period: "/ paket (3 momen)",
    description: "Paket iklan ucapan Natal–Tahun Baru, Puasa, dan Idul Fitri untuk mitra & sekolah.",
    items: TIGA_IN_SATU_ITEMS,
    tax_rate: 0,
    sort: 10,
    detail: TIGA_IN_SATU_DETAIL,
  },
  {
    brand: "bestari-kids",
    name: "Pekan Hari Anak Nasional",
    tier: "Paket Momen · Hari Anak (23 Juli)",
    price: 1_500_000,
    period: "/ paket",
    description: "Paket iklan Hari Anak Nasional bersama ruang karya dan kreativitas anak.",
    items: [
      "Iklan ucapan Hari Anak Nasional (23 Juli)",
      "Banner lomba karya anak",
      "Artikel sponsor kegiatan anak",
      "Free 1 iklan promo program 1 bulan",
      "Iklan tertaut ke media sosial/WhatsApp pemasang",
    ],
    tax_rate: 0,
    sort: 11,
    detail: {
      heading: "PEKAN HARI ANAK NASIONAL",
      subheading: "PAKET IKLAN HARI ANAK NASIONAL",
      jenis: [
        "Iklan ucapan selamat Hari Anak Nasional (23 Juli)",
        "Banner lomba karya dan kreativitas anak",
        "Artikel sponsor kegiatan anak bersama redaksi",
      ],
      durasi: ["Masing-masing jenis iklan mendapat 30 kali tayang (satu bulan, Juli)."],
      harga: "Rp1.500.000 (all in)",
      bonus: [
        "Free 1 iklan promo program/sosialisasi selama 1 bulan tayang",
        "Free support publikasi rilis kegiatan maksimal 5 materi selama durasi program",
        "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
      ],
    },
  },
  {
    brand: "bestari-kids",
    name: "Semarak 17-an",
    tier: "Paket Momen · Agustusan",
    price: 1_500_000,
    period: "/ paket",
    description: "Paket iklan kemerdekaan untuk sekolah, koperasi sekolah, dan komunitas anak.",
    items: [
      "Iklan ucapan Dirgahayu HUT RI",
      "Banner lomba 17-an sekolah",
      "Iklan ucapan selamat HUT ke-81 RI",
      "Free publikasi maks. 5 materi selama Agustus",
      "Iklan tertaut ke media sosial/WhatsApp pemasang",
    ],
    tax_rate: 0,
    sort: 12,
    detail: {
      heading: "SEMARAK 17-AN",
      subheading: "PAKET IKLAN KEMERDEKAAN UNTUK SEKOLAH & KOMUNITAS",
      jenis: [
        "Iklan ucapan selamat HUT Kemerdekaan RI",
        "Banner lomba dan kegiatan 17-an sekolah",
        "Iklan ucapan Dirgahayu untuk instansi mitra",
      ],
      durasi: ["Masing-masing jenis iklan mendapat 30 kali tayang (satu bulan, Agustus)."],
      harga: "Rp1.500.000 (all in)",
      bonus: [
        "Free support publikasi rilis kegiatan maksimal 5 materi selama Agustus",
        "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
        "Laporan tayang dan impresi selama program",
      ],
    },
  },
  {
    brand: "bestari-kids",
    name: "Hari Guru & Bulan Bahasa",
    tier: "Paket Momen · November–Oktober",
    price: 1_500_000,
    period: "/ paket",
    description: "Paket iklan Hari Guru, Bulan Bahasa, dan Sumpah Pemuda untuk dunia pendidikan.",
    items: [
      "Iklan ucapan Hari Guru Nasional (25 November)",
      "Banner Bulan Bahasa & Sumpah Pemuda",
      "Iklan lomba menulis/puisi siswa",
      "Free publikasi karya pemenang maks. 5 materi",
      "Iklan tertaut ke media sosial/WhatsApp pemasang",
    ],
    tax_rate: 0,
    sort: 13,
    detail: {
      heading: "HARI GURU & BULAN BAHASA",
      subheading: "PAKET IKLAN PENDIDIKAN",
      jenis: [
        "Iklan ucapan selamat Hari Guru Nasional (25 November)",
        "Banner Bulan Bahasa dan Sumpah Pemuda (Oktober)",
        "Iklan lomba menulis/puisi antarsiswa",
      ],
      durasi: ["Masing-masing jenis iklan mendapat 30 kali tayang (satu bulan)."],
      harga: "Rp1.500.000 (all in)",
      bonus: [
        "Free publikasi karya pemenang lomba maksimal 5 materi",
        "Free 1 iklan promo program sekolah selama 1 bulan tayang",
        "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
      ],
    },
  },
  {
    brand: "bestari-kids",
    name: "Wisuda & Kelulusan",
    tier: "Paket Momen · Wisuda",
    price: 1_200_000,
    period: "/ paket",
    description: "Paket iklan ucapan wisuda dan kelulusan untuk sekolah, lembaga kursus, dan kampus.",
    items: [
      "Iklan ucapan selamat wisuda/kelulusan",
      "Banner profil sekolah/kampus mitra",
      "Publikasi daftar prestasi siswa",
      "Free 1 iklan promo PPDB/penerimaan siswa 1 bulan",
      "Iklan tertaut ke media sosial/WhatsApp pemasang",
    ],
    tax_rate: 0,
    sort: 14,
    detail: {
      heading: "WISUDA & KELULUSAN",
      subheading: "PAKET IKLAN UCAPAN KELULUSAN",
      jenis: [
        "Iklan ucapan selamat wisuda/kelulusan",
        "Banner profil sekolah/kampus mitra",
        "Publikasi daftar prestasi siswa",
      ],
      durasi: ["Masing-masing jenis iklan mendapat 30 kali tayang (satu bulan)."],
      harga: "Rp1.200.000 (all in)",
      bonus: [
        "Free 1 iklan promo PPDB/penerimaan peserta didik baru selama 1 bulan tayang",
        "Free support publikasi rilis kegiatan maksimal 3 materi",
        "Iklan yang tayang tertaut/terkoneksi dengan akun media sosial/WhatsApp pemasang",
      ],
    },
  },
];

export const MOMENT_BY_NAME: Record<string, MomentDetail> = Object.fromEntries(
  MOMENT_PACKAGES.map((m) => [m.name, m.detail])
);

export const MOMENT_NAMES = new Set(MOMENT_PACKAGES.map((m) => m.name));

export function momentDetailFor(name: string): MomentDetail | undefined {
  return MOMENT_BY_NAME[name];
}

export function isMomentPackage(p: { name: string; tier?: string }): boolean {
  return MOMENT_NAMES.has(p.name) || (p.tier || "").toLowerCase().includes("momen");
}

/** Item produk yang dibuat otomatis untuk paket momen (dipakai juga oleh ensureMomentCatalog). */
export const MOMENT_PRODUCTS: { sku: string; name: string; unit: string; price: number; description: string }[] = [
  {
    sku: "PKT-MOM-3IN1",
    name: "PAKET IKLAN 3 IN 1 — Nataru & Idul Fitri",
    unit: "paket",
    price: 2_000_000,
    description: "Paket iklan ucapan Natal–Tahun Baru, Puasa, dan Idul Fitri — 30 kali tayang per jenis iklan, termuat bonus publikasi dan tautan media sosial/WhatsApp.",
  },
];
