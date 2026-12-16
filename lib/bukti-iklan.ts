import type { BrandKey } from "./types";

/**
 * Katalog bukti tayang iklan: tangkapan layar ukuran mobile (lebar 390 px)
 * untuk setiap posisi iklan yang benar-benar terpasang di situs brand.
 * Berkas gambar berada di `public/bukti-iklan/`.
 */
export type BuktiIklan = {
  src: string;
  slot: string;
  posisi: string;
  ukuran: string;
};

export const BUKTI_IKLAN: Record<BrandKey, BuktiIklan[]> = {
  "bestari-kids": [
    { src: "/bukti-iklan/kids-home-lead.jpg", slot: "home_lead", posisi: "Beranda · setelah hero", ukuran: "1200 × 300 px" },
    { src: "/bukti-iklan/kids-home-sidebar.jpg", slot: "home_sidebar", posisi: "Beranda · sidebar majalah", ukuran: "600 × 600 px" },
    { src: "/bukti-iklan/kids-home-latest.jpg", slot: "home_latest", posisi: "Beranda · setelah karya terbaru", ukuran: "1200 × 300 px" },
  ],
  "swara-bestari": [
    { src: "/bukti-iklan/swara-billboard.jpg", slot: "billboard", posisi: "Billboard · di bawah masthead beranda", ukuran: "970 × 250 px" },
    { src: "/bukti-iklan/swara-halfpage.jpg", slot: "halfpage", posisi: "Half page · kolom samping beranda", ukuran: "300 × 600 px" },
    { src: "/bukti-iklan/swara-square.jpg", slot: "square", posisi: "Square · grid seni beranda", ukuran: "300 × 250 px" },
    { src: "/bukti-iklan/swara-compact.jpg", slot: "compact", posisi: "Compact card · kurasi beranda", ukuran: "320 × 220 px" },
  ],
};

export function defaultLampiran(brandKey: string | undefined | null): BuktiIklan[] {
  const key = (brandKey === "swara-bestari" ? "swara-bestari" : "bestari-kids") as BrandKey;
  return BUKTI_IKLAN[key].map((item) => ({ ...item }));
}

/** Baca `meta.lampiran` (hasil simpan panel dokumen) dan lengkapi dari katalog. */
export function normalizeLampiran(raw: unknown, brandKey: string | undefined | null): BuktiIklan[] {
  const catalog = defaultLampiran(brandKey);
  if (raw === undefined || raw === null) return catalog;
  if (!Array.isArray(raw)) return catalog;
  const out: BuktiIklan[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const src = typeof r.src === "string" ? r.src.trim() : "";
    if (!src) continue;
    const base = catalog.find((c) => c.src === src);
    out.push({
      src,
      slot: typeof r.slot === "string" && r.slot ? r.slot : base?.slot ?? "",
      posisi: typeof r.posisi === "string" && r.posisi ? r.posisi : base?.posisi ?? "Penempatan iklan",
      ukuran: typeof r.ukuran === "string" && r.ukuran ? r.ukuran : base?.ukuran ?? "",
    });
  }
  return out.length ? out : catalog;
}
