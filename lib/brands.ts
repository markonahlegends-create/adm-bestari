import type { Brand, BrandKey } from "./types";

// Profil bawaan dua brand. Semua nilai dapat diubah lewat menu Pengaturan → Profil Brand.
export const DEFAULT_BRANDS: Record<BrandKey, Brand> = {
  "bestari-kids": {
    key: "bestari-kids",
    name: "Bestari Kids",
    tagline: "Seni · Cerita · Budaya",
    about:
      "Majalah digital seni, sastra, dan budaya untuk anak dan remaja. Menghadirkan bacaan dan karya dalam sepuluh rubrik: Puisi, Cerpen, Jurnalistik, Visual Art, Gambar Mewarnai, Komik, Poster, Kabar Kreatif, Prestasi, dan Info Lomba.",
    website: "https://bestari-kids.vercel.app",
    email: "alvarendrakusumah1804@gmail.com",
    phone: "+62 819-4993-5400",
    whatsapp: "+62 819-4993-5400",
    address: "Cilegon – Banten, Indonesia",
    city: "Cilegon",
    established: "2026",
    legalName: "Bestari Kids",
    signerName: "Redaksi Bestari Kids",
    signerTitle: "Pemimpin Redaksi",
    npwp: "",
    bankName: "Bank BCA",
    bankAccount: "1234567890",
    bankHolder: "Redaksi Bestari Kids",
    accent: "#a63d28",
    accentSoft: "#e3a72f",
    ink: "#1f2a44",
    paper: "#fbf7f0",
    motif: "daun",
  },
  "swara-bestari": {
    key: "swara-bestari",
    name: "Swara Bestari",
    tagline: "Suara yang Menjaga Ingatan",
    about:
      "Majalah digital seni, kebudayaan, dan pemikiran. Enam rubrik: Kronik, Esai, Diskursus, Khazanah, Seni, dan Humaniora. Membaca yang tersisa, merawat yang belum selesai.",
    website: "https://swara-bestari.vercel.app",
    email: "alvarendrakusumah1804@gmail.com",
    phone: "+62 819-4993-5400",
    whatsapp: "+62 819-4993-5400",
    address: "Cilegon – Banten, Indonesia",
    city: "Cilegon",
    established: "2026",
    legalName: "Swara Bestari",
    signerName: "Redaksi Swara Bestari",
    signerTitle: "Pemimpin Redaksi",
    npwp: "",
    bankName: "Bank Mandiri",
    bankAccount: "9876543210",
    bankHolder: "Redaksi Swara Bestari",
    accent: "#b08736",
    accentSoft: "#d0af62",
    ink: "#14120f",
    paper: "#f4efe4",
    motif: "hexagon",
  },
};

export const BRAND_KEYS: BrandKey[] = ["bestari-kids", "swara-bestari"];

export function brandLabel(key: string | undefined | null): string {
  if (key === "bestari-kids") return "Bestari Kids";
  if (key === "swara-bestari") return "Swara Bestari";
  return "Umum";
}

export function brandFromDb(key: string, overrides?: Partial<Brand>): Brand {
  const base = DEFAULT_BRANDS[key as BrandKey] ?? DEFAULT_BRANDS["bestari-kids"];
  return { ...base, ...(overrides ?? {}), key: base.key };
}
