// ═══════════════════════════════════════════════════════════════
//  IKLAN POSTER — carousel beranda (setelah bagian Kronik)
//  Aturan keamanan disamakan dengan situs SWARA-BESTARI
//  (src/data/iklan-poster.mjs): alamat gambar lokal /img/… atau
//  URL https, tautan http/https, maksimal 50 poster, poster aktif
//  wajib punya nama dan gambar.
// ═══════════════════════════════════════════════════════════════

import type { BrandKey } from "./types";

export const BATAS_POSTER = 50;

function urlWeb(value: string, protocols: string[]) {
  try {
    const u = new URL(value);
    return protocols.includes(u.protocol) && !!u.hostname && !u.username && !u.password;
  } catch {
    return false;
  }
}

export const gambarPosterAman = (s: string) => /^\/img\/[a-z0-9.-]+$/i.test(s) || urlWeb(s, ["https:"]);
export const tautanPosterAman = (s: string) => urlWeb(s, ["https:", "http:"]);

export function validasiPosterInput(input: { name: string; image: string; href: string; active: boolean }) {
  const name = String(input.name ?? "").trim();
  const image = String(input.image ?? "").trim();
  const href = String(input.href ?? "").trim();
  if (name.length > 160) throw new Error("Nama poster maksimal 160 karakter.");
  if (image.length > 500) throw new Error("Alamat gambar maksimal 500 karakter.");
  if (href.length > 500) throw new Error("Tautan tujuan maksimal 500 karakter.");
  if (image && !gambarPosterAman(image)) {
    throw new Error("Alamat gambar harus berupa path lokal /img/… (huruf kecil, angka, titik, tanda hubung) atau URL https.");
  }
  if (href && !tautanPosterAman(href)) throw new Error("Tautan tujuan harus berupa alamat http:// atau https:// yang valid.");
  if (input.active && (!name || !image)) throw new Error("Poster aktif memerlukan nama dan gambar.");
  return { name, image, href };
}

/** Poster bawaan — sama dengan dua poster yang sedang tayang di situs Swara Bestari. */
export const DEFAULT_POSTERS: { brand: BrandKey; name: string; image: string; href: string; active: number }[] = [
  {
    brand: "swara-bestari",
    name: "Nur Irwantoro, MPd - Bendahara DPC Partai Gerindra Kota Cilegon",
    image: "/img/iklan-poster-whatsapp-image-2026-12-12-at-130044-16vv1.jpg",
    href: "",
    active: 1,
  },
  {
    brand: "swara-bestari",
    name: "Cilegon Enggih",
    image: "/img/iklan-poster-promo-cilegon-enggih-1uzr1.jpg",
    href: "https://cilegon-enggih.vercel.app/",
    active: 1,
  },
];
