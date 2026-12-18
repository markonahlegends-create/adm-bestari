import type { AdSlotRow, Brand, Company, InvoiceItem, PackageRow } from "@/lib/types";
import { Kop, SignatureBlock } from "./Kop";
import { Footer } from "./Footer";
import { BestariKidsMark, SwaraBestariMark } from "@/components/BrandMark";
import { formatRp, formatDate } from "@/lib/format";
import { momentDetailFor, isMomentPackage, type MomentDetail } from "@/lib/momentPackages";

// ═══════════════════════════════════════════════════════════════
//  PROPOSAL PENAWARAN — dengan peta penempatan slot iklan
//  visual untuk masing-masing situs (wireframe halaman asli).
// ═══════════════════════════════════════════════════════════════

export interface ProposalData {
  doc_no: string;
  doc_date: string;
  brand: string;
  title: string;
  contact?: { name: string; company_name: string; address: string; email: string; phone: string };
  meta: {
    type?: string;
    periode?: string;
    durasi?: string;
    package_ids?: number[];
    slot_ids?: number[];
    catatan?: string;
    validity_days?: number;
    payment_terms?: string;
    selected_items?: InvoiceItem[];
  };
}

interface Props {
  doc: ProposalData;
  brand: Brand;
  company: Company;
  slots: AdSlotRow[];
  packages: PackageRow[];
  ledger?: { name: string; publisher?: string; frequency: string; circulation: number; readers: number; audience_note: string } | null;
}

export const SLOT_BADGE = {
  bestari: { bg: "#a63d28", fg: "#fff8f0", soft: "#f7e4d8", ink: "#1f2a44", line: "#c9a08f" },
  swara: { bg: "#7d5c22", fg: "#fbf8f1", soft: "#efe2c4", ink: "#14120f", line: "#b89e66" },
};

function SlotBox({
  slot,
  selected,
  tone,
  className = "",
  style,
  showRate = true,
  horizontal = false,
}: {
  slot?: AdSlotRow;
  selected?: boolean;
  tone: "bestari" | "swara";
  className?: string;
  style?: React.CSSProperties;
  showRate?: boolean;
  horizontal?: boolean;
}) {
  const c = SLOT_BADGE[tone];
  const kids = tone === "bestari";
  if (!slot) {
    return (
      <div
        className={`flex items-center justify-center border border-dashed text-center ${className}`}
        style={{ borderColor: "rgba(120,110,90,.35)", color: "#6b6152", borderRadius: kids ? 6 : 2, fontSize: 6.5, ...style }}
      >
        Konten redaksi
      </div>
    );
  }
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden border-2 border-dashed text-center ${className}`}
      style={{
        borderColor: selected ? c.bg : c.line,
        background: selected ? c.soft : "rgba(255,253,248,.65)",
        borderRadius: kids ? 6 : 2,
        ...style,
      }}
    >
      <div className={`flex ${horizontal ? "flex-row items-center gap-1.5" : "flex-col items-center gap-0.5"} px-1`}>
        <span
          className="inline-flex items-center justify-center rounded-full font-extrabold"
          style={{ background: c.bg, color: c.fg, fontSize: 6.5, padding: "1px 5px", letterSpacing: "0.04em" }}
        >
          {slot.code.toUpperCase().replace("_", "-")}
        </span>
        <span className="font-bold leading-tight" style={{ color: c.ink, fontSize: 6.8 }}>
          {slot.name}
        </span>
        <span style={{ color: "#6b6152", fontSize: 6.2 }}>
          {slot.size} · {showRate ? (slot.rate > 0 ? formatRp(slot.rate) + "/bln" : "hubungi tim iklan") : "tersedia"}
        </span>
      </div>
    </div>
  );
}

// ── Wireframe beranda Bestari Kids
function WireBestariHome({ slots, selected }: { slots: Record<string, AdSlotRow>; selected: Set<string> }) {
  const sel = (code: string) => selected.has(code);
  return (
    <div className="relative overflow-hidden border" style={{ borderColor: "#d9cdb8", borderRadius: 10, background: "#fbf7f0" }}>
      {/* nav */}
      <div className="flex items-center justify-between px-3 py-1.5" style={{ borderBottom: "1px solid #e6dcc8" }}>
        <div className="flex items-center gap-1">
          <BestariKidsMark size={13} />
          <span className="text-[6.5px] font-extrabold" style={{ color: "#1f2a44" }}>Bestari Kids</span>
        </div>
        <div className="flex gap-1.5">
          {["Beranda", "Rubrik", "Karya", "Kirim Karya", "Kerja Sama"].map((n) => (
            <span key={n} style={{ fontSize: 5.6, color: "#55607a" }}>{n}</span>
          ))}
        </div>
        <span className="rounded-sm px-1.5 py-0.5 text-[5.5px] font-bold" style={{ background: "#a63d28", color: "#fff8f0" }}>Jelajah karya</span>
      </div>
      {/* hero */}
      <div className="grid gap-2 px-3 py-2" style={{ gridTemplateColumns: "1.05fr .95fr" }}>
        <div className="flex flex-col justify-center">
          <span style={{ fontSize: 5.6, fontWeight: 800, letterSpacing: ".14em", color: "#a63d28" }}>CERITA · BUDAYA · KARYA ANAK</span>
          <span className="font-bk-display" style={{ fontSize: 13, fontWeight: 600, color: "#1f2a44", lineHeight: 1.05, marginTop: 3 }}>
            Tumbuh dan hidup <em style={{ color: "#a63d28" }}>bersama kreativitas.</em>
          </span>
          <span style={{ fontSize: 5.8, color: "#55607a", marginTop: 3, lineHeight: 1.5 }}>
            Ruang apresiasi seni, sastra, dan budaya anak — sepuluh rubrik karya peserta didik.
          </span>
        </div>
        <div className="relative overflow-hidden" style={{ borderRadius: 6, background: "linear-gradient(135deg,#e9dcc3,#d8c5a3)", minHeight: 66 }}>
          <div className="absolute inset-0 flex items-center justify-center" style={{ opacity: 0.85 }}>
            <BestariKidsMark size={44} />
          </div>
          <span className="absolute left-1.5 top-1.5 rounded-sm px-1 py-0.5 text-[5px] font-extrabold" style={{ background: "#1f2a44", color: "#fbf7f0" }}>CERITA UTAMA</span>
        </div>
      </div>
      {/* SLOT home_lead */}
      <div className="px-3">
        <SlotBox slot={slots.home_lead} selected={sel("home_lead")} tone="bestari" style={{ height: 30 }} horizontal />
      </div>
      {/* columns */}
      <div className="grid gap-2 px-3 py-2" style={{ gridTemplateColumns: "1.6fr .8fr" }}>
        <div className="space-y-1.5">
          <span style={{ fontSize: 6.4, fontWeight: 800, color: "#1f2a44" }}>Karya &amp; Bacaan Terbaru</span>
          <div className="grid grid-cols-3 gap-1.5">
            {["Puisi", "Visual Art", "Komik"].map((t, i) => (
              <div key={t} className="overflow-hidden" style={{ border: "1px solid #e6dcc8", borderRadius: 4, background: "#fffdf8" }}>
                <div style={{ height: 20, background: i === 1 ? "#e3c9a1" : i === 0 ? "#d7e2d2" : "#e8d4c8" }} />
                <div className="px-1 py-0.5">
                  <span style={{ fontSize: 5.4, fontWeight: 700, color: "#1f2a44", display: "block" }}>{t}</span>
                  <span style={{ fontSize: 5, color: "#5f6a7d" }}>Rubrik {t}</span>
                </div>
              </div>
            ))}
          </div>
          {/* SLOT home_latest */}
          <SlotBox slot={slots.home_latest} selected={sel("home_latest")} tone="bestari" style={{ height: 26 }} horizontal />
        </div>
        <div className="space-y-1.5">
          <SlotBox slot={slots.home_sidebar} selected={sel("home_sidebar")} tone="bestari" style={{ height: 70 }} />
          <div style={{ border: "1px solid #e6dcc8", borderRadius: 4, background: "#fffdf8", padding: 4 }}>
            <span style={{ fontSize: 5.4, fontWeight: 800, color: "#1f2a44", display: "block" }}>Rubrik pilihan</span>
            {["Puisi", "Cerpen", "Jurnalistik", "Kabar Kreatif"].map((r) => (
              <span key={r} style={{ fontSize: 5.2, color: "#55607a", display: "block", borderBottom: "1px dotted #e6dcc8", padding: "1.5px 0" }}>{r}</span>
            ))}
          </div>
        </div>
      </div>
      {/* mitra */}
      <div className="mx-3 mb-2 px-2 py-1.5" style={{ borderTop: "1px solid #e6dcc8" }}>
        <span style={{ fontSize: 5.4, fontWeight: 800, letterSpacing: ".1em", color: "#a63d28" }}>MITRA &amp; SPONSOR</span>
        <div className="mt-1">
          <SlotBox slot={slots.sponsor_logos} selected={sel("sponsor_logos")} tone="bestari" style={{ height: 20 }} horizontal />
        </div>
      </div>
    </div>
  );
}

// ── Wireframe halaman artikel & galeri Bestari Kids
function WireBestariArticle({ slots, selected }: { slots: Record<string, AdSlotRow>; selected: Set<string> }) {
  const sel = (code: string) => selected.has(code);
  return (
    <div className="relative overflow-hidden border" style={{ borderColor: "#d9cdb8", borderRadius: 10, background: "#fbf7f0" }}>
      <div className="flex items-center justify-between px-3 py-1.5" style={{ borderBottom: "1px solid #e6dcc8" }}>
        <span className="text-[6.5px] font-extrabold" style={{ color: "#1f2a44" }}>Artikel CMS</span>
        <span style={{ fontSize: 5.6, color: "#5f6a7d" }}>bestari-kids.vercel.app/artikel/…</span>
      </div>
      <div className="px-3 py-2">
        <span style={{ fontSize: 5.4, fontWeight: 800, letterSpacing: ".1em", color: "#a63d28" }}>VISUAL ART</span>
        <p className="font-bk-display" style={{ fontSize: 9.5, fontWeight: 600, color: "#1f2a44", lineHeight: 1.15, marginTop: 2 }}>
          Ketika Daun Menari Bersama Warna
        </p>
        <div className="mt-1.5 space-y-1">
          {[92, 100, 86].map((w, i) => (
            <div key={i} style={{ height: 3, width: `${w}%`, borderRadius: 2, background: "#e3d9c6" }} />
          ))}
        </div>
        <div className="my-2">
          <SlotBox slot={slots.editorial_middle} selected={sel("editorial_middle")} tone="bestari" style={{ height: 30 }} horizontal />
        </div>
        <div className="space-y-1">
          {[96, 88, 94, 70].map((w, i) => (
            <div key={i} style={{ height: 3, width: `${w}%`, borderRadius: 2, background: "#e3d9c6" }} />
          ))}
        </div>
        <div className="mt-2">
          <SlotBox slot={slots.editorial_end} selected={sel("editorial_end")} tone="bestari" style={{ height: 26 }} horizontal />
        </div>
      </div>
    </div>
  );
}

function WireBestariGallery({ slots, selected }: { slots: Record<string, AdSlotRow>; selected: Set<string> }) {
  const sel = (code: string) => selected.has(code);
  return (
    <div className="relative overflow-hidden border" style={{ borderColor: "#d9cdb8", borderRadius: 10, background: "#fbf7f0" }}>
      <div className="flex items-center justify-between px-3 py-1.5" style={{ borderBottom: "1px solid #e6dcc8" }}>
        <span className="text-[6.5px] font-extrabold" style={{ color: "#1f2a44" }}>Galeri Karya &amp; Karya Peserta</span>
        <span style={{ fontSize: 5.6, color: "#5f6a7d" }}>/karya</span>
      </div>
      <div className="px-3 py-2">
        <SlotBox slot={slots.gallery_top} selected={sel("gallery_top")} tone="bestari" style={{ height: 26 }} horizontal />
        <div className="mt-2 grid gap-2" style={{ gridTemplateColumns: "1.55fr .8fr" }}>
          <div className="space-y-1.5">
            <SlotBox slot={slots.work_top} selected={sel("work_top")} tone="bestari" style={{ height: 24 }} horizontal />
            <div className="grid grid-cols-2 gap-1.5">
              {["Ketika Daun Menari", "Penjaga Taman Kecil"].map((t, i) => (
                <div key={t} style={{ border: "1px solid #e6dcc8", borderRadius: 4, background: "#fffdf8", overflow: "hidden" }}>
                  <div style={{ height: 22, background: i ? "#e8d8bf" : "#d9e3d4" }} />
                  <div className="px-1 py-0.5">
                    <span style={{ fontSize: 5.4, fontWeight: 700, color: "#1f2a44" }}>{t}</span>
                  </div>
                </div>
              ))}
            </div>
            <SlotBox slot={slots.work_end} selected={sel("work_end")} tone="bestari" style={{ height: 24 }} horizontal />
          </div>
          <SlotBox slot={slots.gallery_sidebar} selected={sel("gallery_sidebar")} tone="bestari" style={{ height: 92 }} />
        </div>
      </div>
    </div>
  );
}

// ── Wireframe beranda & artikel Swara Bestari
function WireSwaraHome({ slots, selected }: { slots: Record<string, AdSlotRow>; selected: Set<string> }) {
  const sel = (code: string) => selected.has(code);
  const Sl = (code: string, h: number, horizontal = false) => (
    <SlotBox slot={slots[code]} selected={sel(code)} tone="swara" style={{ height: h }} horizontal={horizontal} />
  );
  return (
    <div className="relative overflow-hidden border" style={{ borderColor: "#c9b88e", background: "#f4efe4" }}>
      {/* masthead */}
      <div className="flex items-center justify-between px-3 py-1.5" style={{ borderBottom: "2px solid #14120f" }}>
        <div className="flex items-center gap-1">
          <SwaraBestariMark size={12} tone="#7d5c22" />
          <span className="font-sb-display" style={{ fontSize: 7.5, fontWeight: 700, letterSpacing: ".16em", color: "#7d5c22" }}>SWARA BESTARI</span>
        </div>
        <div className="flex gap-1.5 font-sb-sans">
          {["Kronik", "Esai", "Diskursus", "Khazanah", "Seni", "Humaniora"].map((n) => (
            <span key={n} style={{ fontSize: 5.2, letterSpacing: ".08em", color: "#3d3830" }}>{n}</span>
          ))}
        </div>
      </div>
      <div className="px-3 pt-2">{Sl("billboard", 26, true)}</div>
      {/* lead + sidebar */}
      <div className="grid gap-2 p-2" style={{ gridTemplateColumns: "1.55fr .85fr" }}>
        <div>
          <div className="relative overflow-hidden" style={{ borderRadius: 2, background: "linear-gradient(135deg,#2a2621,#4a4238)", minHeight: 46 }}>
            <div className="absolute inset-0 flex flex-col justify-end p-2">
              <span className="font-sb-sans" style={{ fontSize: 4.6, letterSpacing: ".16em", color: "#d0af62" }}>LAPORAN UTAMA · KRONIK</span>
              <span className="font-sb-display" style={{ fontSize: 8.6, fontWeight: 600, color: "#f4efe4", lineHeight: 1.12 }}>Perangkap Seremoni: Ramai Dirayakan Sepi Keberlanjutan</span>
              <span className="font-sb-body" style={{ fontSize: 5, color: "#c9c0b0", fontStyle: "italic" }}>Oleh Tim Redaksi · 6 menit baca</span>
            </div>
          </div>
          <div className="mt-1.5">{Sl("leaderboard", 16, true)}</div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {["Esai", "Khazanah"].map((t) => (
              <div key={t} style={{ border: "1px solid #d8ccb2", background: "#fbf8f1", padding: "2px 3px" }}>
                <span className="font-sb-sans" style={{ fontSize: 4.6, letterSpacing: ".1em", color: "#7d5c22", display: "block" }}>{t.toUpperCase()}</span>
                <span className="font-sb-display" style={{ fontSize: 5.8, color: "#14120f", fontWeight: 600 }}>Mojok di Tengah Moderenisasi…</span>
              </div>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <div>
              <span className="font-sb-sans" style={{ fontSize: 4.6, letterSpacing: ".12em", color: "#7d5c22" }}>INFO KOMERSIAL · NATIVE</span>
              <div className="mt-0.5">{Sl("native", 26, true)}</div>
            </div>
            <div>{Sl("compact", 30)}</div>
          </div>
        </div>
        <div className="space-y-1.5">
          {Sl("square", 26, true)}
          {Sl("halfpage", 74)}
          <div style={{ border: "1px solid #d8ccb2", background: "#fbf8f1", padding: 4 }}>
            <span className="font-sb-display" style={{ fontSize: 5.8, color: "#14120f", fontWeight: 600, display: "block" }}>Terkini</span>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex justify-between" style={{ borderBottom: "1px dotted #d8ccb2", padding: "1.6px 0" }}>
                <span style={{ fontSize: 5, color: "#3d3830" }}>Catatan redaksi {i}</span>
                <span style={{ fontSize: 4.6, color: "#7d5c22" }}>13 Des</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* newsletter */}
      <div className="mx-3 mb-2 grid gap-2" style={{ gridTemplateColumns: "1fr 1fr", alignItems: "center" }}>
        <div>
          <span className="font-sb-sans" style={{ fontSize: 4.8, letterSpacing: ".14em", color: "#7d5c22" }}>SURAT SWARA · NEWSLETTER</span>
          <p className="font-sb-display" style={{ fontSize: 7, fontWeight: 600, color: "#14120f", lineHeight: 1.15 }}>Satu surat, setiap Jumat.</p>
        </div>
        {Sl("newsletter", 22, true)}
      </div>
      <div className="px-3 pb-2">{Sl("strip", 15, true)}</div>
    </div>
  );
}

function WireSwaraArticle({ slots, selected }: { slots: Record<string, AdSlotRow>; selected: Set<string> }) {
  const sel = (code: string) => selected.has(code);
  return (
    <div className="relative overflow-hidden border" style={{ borderColor: "#c9b88e", background: "#f4efe4" }}>
      <div className="flex items-center justify-between px-3 py-1.5" style={{ borderBottom: "2px solid #14120f" }}>
        <span className="font-sb-display" style={{ fontSize: 7.5, fontWeight: 700, letterSpacing: ".16em", color: "#7d5c22" }}>SWARA BESTARI</span>
        <span className="font-sb-sans" style={{ fontSize: 5.2, color: "#5f5a4c" }}>Halaman artikel</span>
      </div>
      <div className="grid gap-2 p-2" style={{ gridTemplateColumns: "1.7fr .55fr" }}>
        <div>
          <span className="font-sb-sans" style={{ fontSize: 4.8, letterSpacing: ".14em", color: "#7d5c22" }}>KRONIK · 13 DESEMBER 2026</span>
          <p className="font-sb-display" style={{ fontSize: 9.2, fontWeight: 600, color: "#14120f", lineHeight: 1.12, marginTop: 1 }}>Perangkap Seremoni: Ramai Dirayakan Sepi Keberlanjutan</p>
          <div className="mt-1.5 space-y-1">
            {[100, 94, 98, 76].map((w, i) => (
              <div key={i} style={{ height: 2.6, width: `${w}%`, background: "#d8cdb6", borderRadius: 1 }} />
            ))}
          </div>
          <div className="my-2">{sel("leaderboard") || true ? <SlotBox slot={slots.leaderboard} selected={sel("leaderboard")} tone="swara" style={{ height: 15 }} horizontal /> : null}</div>
          <div className="space-y-1">
            {[100, 90, 96, 84, 92].map((w, i) => (
              <div key={i} style={{ height: 2.6, width: `${w}%`, background: "#d8cdb6", borderRadius: 1 }} />
            ))}
          </div>
          <div className="mt-2">{sel("square") || true ? <SlotBox slot={slots.square} selected={sel("square")} tone="swara" style={{ height: 26 }} horizontal /> : null}</div>
        </div>
        <div className="space-y-1.5">
          <SlotBox slot={slots.skyscraper} selected={sel("skyscraper")} tone="swara" style={{ height: 92 }} />
          <div style={{ border: "1px solid #d8ccb2", background: "#fbf8f1", padding: 3 }}>
            <span className="font-sb-sans" style={{ fontSize: 4.6, letterSpacing: ".1em", color: "#7d5c22" }}>PILIHAN REDAKSI</span>
            <span className="font-sb-display" style={{ fontSize: 5.2, color: "#14120f", display: "block", marginTop: 1 }}>Memproduksi Lawakan</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
export function ProposalDoc({ doc, brand, company, slots, packages, ledger }: Props) {
  const isKids = brand.key !== "swara-bestari";
  const tone: "bestari" | "swara" = isKids ? "bestari" : "swara";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const paper = isKids ? "#fbf7f0" : "#f4efe4";
  const meta = doc.meta || {};
  const selectedSlotIds = new Set(meta.slot_ids ?? []);
  const selectedPackageIds = new Set(meta.package_ids ?? []);
  const slotByCode: Record<string, AdSlotRow> = {};
  for (const s of slots) slotByCode[s.code] = s;
  const selectedCodes = new Set(slots.filter((s) => selectedSlotIds.has(s.id)).map((s) => s.code));
  const brandSlots = slots.filter((s) => s.brand === brand.key).sort((a, b) => a.sort - b.sort);
  const brandPackages = packages.filter((p) => p.brand === brand.key).sort((a, b) => a.sort - b.sort);
  // Paket momen terpilih → halaman format baku A–D (termasuk PAKET IKLAN 3 IN 1)
  const momentSelected = brandPackages
    .filter((p) => selectedPackageIds.has(p.id) && (p.moment_detail || isMomentPackage(p)))
    .map((p) => {
      let detail: MomentDetail | undefined;
      if (p.moment_detail) {
        try { detail = JSON.parse(p.moment_detail) as MomentDetail; } catch { detail = undefined; }
      }
      return { pkg: p, detail: detail ?? momentDetailFor(p.name) };
    })
    .filter((x): x is { pkg: PackageRow; detail: MomentDetail } => Boolean(x.detail));
  const validity = meta.validity_days ?? 14;
  const periode = meta.periode || "—";
  const items = meta.selected_items ?? [];
  const totalSelected = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0) * (1 + (Number(it.tax_rate) || 0) / 100), 0);

  // Lembar dibuat flex-kolom agar footer berada di alur dokumen (mt-auto) dan
  // tidak pernah menimpa isi sampul/halaman; .sheet tetap memakai min-height 297mm.
  const pageShell = (children: React.ReactNode, key: string) => (
    <article key={key} className="sheet flex flex-col" style={{ background: paper }}>
      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      {children}
      <Footer brand={brand} company={company} flow />
    </article>
  );

  // Paket reguler vs paket momen/musiman (punya halaman format A–D sendiri).
  const isMomentPkg = (p: PackageRow) => Boolean(p.moment_detail) || isMomentPackage(p);
  const regularPackages = brandPackages.filter((p) => !isMomentPkg(p));
  const momentPackages = brandPackages.filter(isMomentPkg);
  const otherMomentPackages = momentPackages.filter((p) => !selectedPackageIds.has(p.id));

  // ── HALAMAN 1: COVER
  const cover = pageShell(
    <>
      {/* Hero dekoratif — berada di alur dokumen sehingga tidak menimpa teks */}
      <div className="relative w-full shrink-0 overflow-hidden" style={{ background: isKids ? "#f6ecd9" : "#14120f" }}>
        {isKids ? (
          <>
            <div className="paper-grain pointer-events-none absolute inset-0" />
            <svg viewBox="0 0 800 240" className="relative block h-auto w-full" aria-hidden="true">
              <circle cx="660" cy="70" r="120" fill="#f4e7d2" />
              <circle cx="660" cy="70" r="74" fill="none" stroke="#e3a72f" strokeWidth="1.5" opacity=".7" />
              <circle cx="660" cy="70" r="46" fill="none" stroke="#e3a72f" strokeWidth="1" opacity=".5" />
              {Array.from({ length: 14 }).map((_, i) => (
                <ellipse key={i} cx={680 + Math.cos((i / 14) * Math.PI * 2) * 30} cy={70 + Math.sin((i / 14) * Math.PI * 2) * 30} rx="13" ry="4" fill={i % 3 === 0 ? "#a63d28" : i % 3 === 1 ? "#2f6b4a" : "#e3a72f"} transform={`rotate(${(i / 14) * 360} ${680 + Math.cos((i / 14) * Math.PI * 2) * 30} ${70 + Math.sin((i / 14) * Math.PI * 2) * 30})`} opacity=".8" />
              ))}
              <circle cx="680" cy="70" r="10" fill="#e3a72f" />
              <path d="M40 200 C 180 130, 330 232, 480 168 S 700 210, 790 140" fill="none" stroke="#a63d28" strokeWidth="1.8" opacity=".65" />
              <path d="M60 224 C 210 168, 350 246, 500 196 S 710 226, 780 174" fill="none" stroke="#e3a72f" strokeWidth="1.4" opacity=".75" />
              {[[130, 174, -18, "#2f6b4a"], [250, 188, 14, "#a63d28"], [360, 196, -8, "#e3a72f"], [470, 176, 18, "#2f6690"], [580, 190, -14, "#2f6b4a"], [690, 172, 10, "#a63d28"]].map(([x, y, r, c], i) => (
                <ellipse key={i} cx={Number(x)} cy={Number(y)} rx="15" ry="5" fill={String(c)} opacity=".8" transform={`rotate(${r} ${x} ${y})`} />
              ))}
            </svg>
          </>
        ) : (
          <>
            <svg viewBox="0 0 800 270" className="relative block h-auto w-full" aria-hidden="true">
              <rect width="800" height="270" fill="#14120f" />
              <rect x="24" y="24" width="752" height="222" fill="none" stroke="#d0af62" strokeWidth="1" opacity=".55" />
              <path d="M400 44 L436 182 L400 252 L364 182 Z" fill="none" stroke="#d0af62" strokeWidth="1.2" opacity=".55" />
              {Array.from({ length: 28 }).map((_, i) => {
                const h = Math.abs(Math.sin(i * 0.55)) * 92 + 8;
                return <line key={i} x1={400 + (i - 14) * 17} y1={140 - h / 2} x2={400 + (i - 14) * 17} y2={140 + h / 2} stroke="#d0af62" strokeWidth="1.3" opacity={0.25 + Math.abs(Math.sin(i * 0.55)) * 0.5} />;
              })}
            </svg>
            <div className="absolute right-8 top-6">
              <SwaraBestariMark size={62} tone="#d0af62" />
            </div>
          </>
        )}
      </div>

      <div className={`relative flex flex-1 flex-col px-12 pb-6 pt-7 ${isKids ? "" : "font-sb-body"}`}>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.34em]" style={{ color: accent }}>
          Proposal Kerja Sama &amp; Penempatan Iklan
        </p>
        <h1 className={`${isKids ? "font-bk-display" : "font-sb-display"} mt-3 text-[46px] font-semibold leading-[1.02] tracking-[-0.02em]`} style={{ color: ink }}>
          {isKids ? (
            <>
              Tumbuh dan hidup
              <br />
              <em style={{ color: "#a63d28" }}>bersama kreativitas.</em>
            </>
          ) : (
            <>
              Berbicara pada pembaca
              <br />
              <em style={{ color: "#7d5c22", fontStyle: "italic" }}>yang memilih untuk membaca.</em>
            </>
          )}
        </h1>
        <p className={`${isKids ? "" : "font-sb-body"} mt-5 max-w-[380px] text-[12.5px] leading-relaxed`} style={{ color: isKids ? "#55607a" : "#4a443a" }}>
          {isKids
            ? "Penawaran kemitraan edukasi & budaya Bestari Kids — majalah digital seni, sastra, dan budaya anak dengan sepuluh rubrik karya peserta didik."
            : "Penawaran kemitraan media Swara Bestari — majalah digital seni, kebudayaan, dan pemikiran dengan enam rubrik dan pembaca yang menyisihkan waktu untuk membaca."}
        </p>

        <div className="mt-7 grid grid-cols-2 gap-4">
          <div className="border-l-2 pl-4" style={{ borderColor: accent }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.24em]" style={{ color: "#5f6a7d" }}>Ditujukan kepada</p>
            <p className={`${isKids ? "font-bk-display" : "font-sb-display"} mt-1 text-[19px] font-semibold`} style={{ color: ink }}>{doc.contact?.name || "Calon Mitra"}</p>
            {doc.contact?.company_name && doc.contact.company_name !== doc.contact.name && <p className="text-[11px]" style={{ color: "#4b5670" }}>{doc.contact.company_name}</p>}
            {doc.contact?.address && <p className="mt-0.5 whitespace-pre-line text-[10.5px]" style={{ color: "#4b5670" }}>{doc.contact.address}</p>}
          </div>
          <div className="border-l-2 pl-4" style={{ borderColor: isKids ? "#e3a72f" : "#d0af62" }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.24em]" style={{ color: "#5f6a7d" }}>Diterbitkan oleh</p>
            <p className={`${isKids ? "font-bk-display" : "font-sb-display"} mt-1 text-[19px] font-semibold`} style={{ color: ink }}>{brand.name}</p>
            <p className="text-[10.5px]" style={{ color: "#4b5670" }}>{brand.website.replace(/^https?:\/\//, "")}</p>
            <p className="text-[10.5px]" style={{ color: "#4b5670" }}>{brand.email} · {brand.phone}</p>
          </div>
        </div>

        {/* Blok nomor & tanggal — di alur dokumen, menempel di atas footer */}
        <div className="mt-auto pt-8">
          <div className="flex items-end justify-between gap-4 border-t pt-4" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e" }}>
            <div className="text-[10.5px] leading-relaxed" style={{ color: "#4b5670" }}>
              <p><span style={{ color: "#5f6a7d" }}>Nomor: </span><span className="font-bold" style={{ color: ink }}>{doc.doc_no}</span></p>
              <p><span style={{ color: "#5f6a7d" }}>Tanggal: </span>{formatDate(doc.doc_date)}</p>
              <p><span style={{ color: "#5f6a7d" }}>Periode penayangan: </span>{periode}</p>
            </div>
            <div className="text-right text-[10.5px] leading-relaxed" style={{ color: "#4b5670" }}>
              <p className="font-bold" style={{ color: ink }}>{company.name}</p>
              <p>{company.address}, {company.city}</p>
              <p>{company.phone} · {company.email}</p>
            </div>
          </div>
        </div>
      </div>
    </>,
    "cover"
  );

  // ── HALAMAN 2: TENTANG & AUDIENS & ARAH KOLABORASI
  const about = pageShell(
    <>
      <Kop brand={brand} compact />
      <div className={`px-9 pb-10 pt-5 ${isKids ? "" : "font-sb-body"}`} style={{ color: ink }}>
        <SectionTitle tone={tone} no="01" title="Tentang Kami" />
        <p className="text-[11px] leading-[1.75]">{brand.about}</p>
        <div className="mt-3 grid grid-cols-3 gap-3 text-[10px]">
          {[
            { l: "Berdiri", v: brand.established || company.founded || "2026" },
            { l: "Penerbit", v: ledger?.publisher || brand.legalName || brand.name },
            { l: "Frekuensi", v: ledger?.frequency || "Harian (daring)" },
            { l: "Situs", v: brand.website.replace(/^https?:\/\//, "") },
            { l: "Pembaca", v: ledger?.readers ? `${ledger.readers.toLocaleString("id-ID")} orang/bulan` : "—" },
            { l: "Sirkulasi", v: ledger?.circulation ? `${ledger.circulation.toLocaleString("id-ID")} eks/bulan` : "—" },
          ].map((x) => (
            <div key={x.l} className="rounded-lg border p-2.5" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
              <p className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: "#5f6a7d" }}>{x.l}</p>
              <p className="mt-0.5 text-[10.5px] font-bold" style={{ color: ink }}>{x.v}</p>
            </div>
          ))}
        </div>
        {ledger?.audience_note && (
          <div className="mt-3 rounded-lg p-3 text-[10.5px] leading-relaxed" style={{ background: isKids ? "#f1e7d8" : "#efe9db", color: "#3d3830" }}>
            <p className="mb-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: accent }}>Potret Pembaca</p>
            {ledger.audience_note}
          </div>
        )}

        <SectionTitle tone={tone} no="02" title="Arah Kolaborasi" />
        <div className="grid grid-cols-2 gap-2.5 text-[10.5px] leading-relaxed">
          {(isKids
            ? [
                { t: "Penempatan banner kontekstual", d: "Materi edukatif atau promosi relevan dalam ruang berlabel iklan pada beranda, galeri, dan artikel." },
                { t: "Dukungan program literasi", d: "Pembahasan kegiatan membaca, seni, dan budaya berdasarkan lingkup yang disepakati bersama." },
                { t: "Penyelenggaraan event", d: "Lokakarya seni, kelas menulis, diskusi literasi, atau lomba kreatif atas inisiatif redaksi maupun permintaan mitra." },
                { t: "Informasi kegiatan", d: "Pengenalan program atau lomba dengan sumber, syarat, periode, dan status yang jelas. Artikel sponsor dilabeli dan ditinjau redaksi." },
              ]
            : [
                { t: "Iklan display", d: "Billboard, leaderboard, half page, square, strip, skyscraper, dan compact card yang menyatu dengan tata letak editorial." },
                { t: "Konten native “Mata Surat”", d: "Ditulis tim redaksi, disetujui mitra, dan selalu berlabel jelas sebagai konten bersponsor." },
                { t: "Newsletter takeover", d: "Kehadiran merek pada Surat Swara — surat kabar email mingguan yang dibaca pelanggan setia." },
                { t: "Kemitraan editorial", d: "Percakapan/diskursus bersama mitra, sponsor rubrik eksklusif, dan laporan audiens mendalam." },
              ]
          ).map((x) => (
            <div key={x.t} className="rounded-lg border p-2.5" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
              <p className="text-[10.5px] font-bold" style={{ color: accent }}>{x.t}</p>
              <p className="mt-0.5" style={{ color: "#4b5670" }}>{x.d}</p>
            </div>
          ))}
        </div>

        <SectionTitle tone={tone} no="03" title="Tahapan Kerja Sama" />
        <ol className="grid grid-cols-3 gap-2 text-[10px] leading-snug">
          {(isKids
            ? ["Mitra mengisi formulir di halaman Kerja Sama.", "Admin meninjau permintaan berstatus Baru.", "Redaksi menghubungi mitra melalui email.", "Kesepakatan materi, slot, periode, dan biaya tertulis.", "Admin memasang banner dan mengirim tautan penayangan.", "Evaluasi berdasarkan keluaran yang disepakati."]
            : ["Mitra menghubungi tim iklan melalui WhatsApp atau surel.", "Tim menyusun rekomendasi format dan jadwal.", "Penawaran tertulis dan kesepakatan periode.", "Materi banner diterima dan diperiksa redaksi.", "Penayangan dimulai dan laporan dikirim berkala.", "Evaluasi bersama di akhir periode kampanye."]
          ).map((s, i) => (
            <li key={i} className="rounded-lg border p-2" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
              <span className="font-bold" style={{ color: accent }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="ml-1" style={{ color: "#3d3830" }}>{s}</span>
            </li>
          ))}
        </ol>
      </div>
    </>,
    "about"
  );

  // ── HALAMAN 3: PETA SLOT IKLAN (WIREFRAME)
  const mapPage = pageShell(
    <>
      <Kop brand={brand} compact />
      <div className={`px-9 pb-10 pt-5 ${isKids ? "" : "font-sb-body"}`} style={{ color: ink }}>
        <SectionTitle tone={tone} no="04" title={`Peta Penempatan Slot Iklan — ${brand.name}`} />
        <p className="mb-3 text-[10px] leading-relaxed" style={{ color: "#4b5670" }}>
          Denah berikut menunjukkan ukuran dan posisi sebenarnya pada halaman {brand.name}. Slot yang tercantum dalam penawaran ini
          ditandai dengan garis penuh dan nomor kode. Ketersediaan dikonfirmasi redaksi.
        </p>

        {isKids ? (
          <div className="space-y-3">
            <div>
              <p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.2em]" style={{ color: accent }}>A · Beranda</p>
              <WireBestariHome slots={slotByCode} selected={selectedCodes} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.2em]" style={{ color: accent }}>B · Artikel CMS</p>
                <WireBestariArticle slots={slotByCode} selected={selectedCodes} />
              </div>
              <div>
                <p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.2em]" style={{ color: accent }}>C · Galeri &amp; Karya Peserta</p>
                <WireBestariGallery slots={slotByCode} selected={selectedCodes} />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="mb-1 font-sb-sans text-[9px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>A · Beranda (billboard, sidebar, native, newsletter, strip)</p>
              <WireSwaraHome slots={slotByCode} selected={selectedCodes} />
            </div>
            <div>
              <p className="mb-1 font-sb-sans text-[9px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>B · Halaman Artikel (leaderboard, skyscraper, square)</p>
              <WireSwaraArticle slots={slotByCode} selected={selectedCodes} />
            </div>
          </div>
        )}
      </div>
    </>,
    "map"
  );

  // ── HALAMAN 4: DAFTAR SLOT & TARIF
  const ratePage = pageShell(
    <>
      <Kop brand={brand} compact />
      <div className={`px-9 pb-10 pt-5 ${isKids ? "" : "font-sb-body"}`} style={{ color: ink }}>
        <SectionTitle tone={tone} no="05" title="Daftar Slot & Tarif" />
        <div className="overflow-hidden rounded-lg border" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e" }}>
          <table className="w-full border-collapse text-[9.8px]">
            <thead>
              <tr style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Kode</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Slot</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Penempatan</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Ukuran</th>
                <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Tarif / Bulan</th>
                <th className="px-2 py-1.5 text-center font-bold uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {brandSlots.map((s, i) => {
                const picked = selectedSlotIds.has(s.id);
                return (
                  <tr key={s.id} style={{ borderTop: i ? `1px solid ${isKids ? "#e9e0cf" : "#ddd2bb"}` : "none", background: picked ? (isKids ? "#f7e9df" : "#f1e7cd") : undefined }}>
                    <td className="px-2 py-1.5 font-mono text-[8.8px] font-bold" style={{ color: accent }}>{s.code}</td>
                    <td className="px-2 py-1.5 font-semibold">{s.name}</td>
                    <td className="px-2 py-1.5" style={{ color: "#4b5670" }}>{s.placement}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{s.size}</td>
                    <td className="px-2 py-1.5 text-right font-bold tabular-nums">
                      {s.rate > 0 ? formatRp(s.rate) : <span className="font-semibold italic" style={{ color: "#5b6478" }}>Hubungi tim iklan</span>}
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      {picked ? (
                        <span className="inline-block rounded-full px-1.5 py-0.5 text-[7.5px] font-extrabold" style={{ background: accent, color: "#fbf8f1" }}>DITAWARKAN</span>
                      ) : (
                        <span className="text-[8px] font-bold" style={{ color: "#2f6b4a" }}>Tersedia</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[8.5px] italic" style={{ color: "#5f6a7d" }}>
          * Tarif belum termasuk PPN. Harga dapat disesuaikan untuk paket lintas area, periode lebih dari satu bulan, atau kolaborasi program.
        </p>

        <SectionTitle tone={tone} no="06" title="Paket Kemitraan" />
        <div className="grid grid-cols-3 gap-3">
          {regularPackages.map((p) => {
            const picked = selectedPackageIds.has(p.id);
            let list: string[] = [];
            try { list = JSON.parse(p.items || "[]"); } catch { list = []; }
            return (
              <div
                key={p.id}
                className="relative flex flex-col rounded-xl p-3 text-[9.5px] leading-snug"
                style={{
                  border: `1.5px solid ${picked ? accent : isKids ? "#e0d6c2" : "#d8ccb2"}`,
                  background: picked ? (isKids ? "#f7e9df" : "#f1e7cd") : isKids ? "#fffdf8" : "#fbf8f1",
                }}
              >
                <span className="text-[7.5px] font-extrabold uppercase tracking-[0.18em]" style={{ color: accent }}>
                  {p.moment_detail || isMomentPackage(p) ? "★ Paket Momen · " : ""}{p.tier}
                </span>
                <p className={`${isKids ? "font-bk-display" : "font-sb-display"} mt-0.5 text-[16px] font-semibold`} style={{ color: ink }}>{p.name}</p>
                <p className="mt-1">
                  <span className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[15px] font-bold`} style={{ color: accent }}>{formatRp(p.price)}</span>
                  <span style={{ color: "#5b6478" }}> {p.period}</span>
                </p>
                <p className="mt-1 italic" style={{ color: "#4b5670" }}>{p.description}</p>
                <ul className="mt-1.5 space-y-0.5">
                  {list.map((it) => (
                    <li key={it} className="flex gap-1.5" style={{ color: "#3d3830" }}>
                      <span className="mt-[3.5px] inline-block h-[4px] w-[4px] shrink-0 rotate-45" style={{ background: accent }} aria-hidden="true" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
                {picked && (
                  <span className="absolute -top-2 right-2 rounded-full px-2 py-0.5 text-[7px] font-extrabold uppercase tracking-wider" style={{ background: accent, color: "#fbf8f1" }}>
                    Dipilih
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {regularPackages.length === 0 && (
          <p className="rounded-lg border border-dashed p-3 text-[10px] italic" style={{ borderColor: isKids ? "#c9a08f" : "#b89e66", color: "#5f5a4c" }}>
            Paket kemitraan reguler belum ditambahkan.
          </p>
        )}
        {momentPackages.length > 0 && (
          <p className="mt-2 text-[8.5px] italic" style={{ color: "#5f6a7d" }}>
            * Paket momen &amp; musiman ({momentPackages.length} paket) dirinci dengan format A–D pada halaman tersendiri.
          </p>
        )}
      </div>
    </>,
    "rates"
  );

  // ── HALAMAN PAKET MOMEN (bila ada paket momen terpilih)
  //     Paket terpilih ditampilkan ringkas berdampingan (format A–D) agar muat satu
  //     lembar; paket momen lain ditawarkan sebagai pilihan tambahan.
  const momentPage = momentSelected.length
    ? pageShell(
        <>
          <Kop brand={brand} compact />
          <div className={`px-9 pb-10 pt-5 ${isKids ? "" : "font-sb-body"}`} style={{ color: ink }}>
            <SectionTitle tone={tone} no="07" title="Paket Momen & Musiman" />
            <p className="mb-3 text-[10px] leading-relaxed" style={{ color: "#4b5670" }}>
              Penawaran paket iklan bertema momen besar sepanjang tahun. Format baku setiap paket: <b>A</b> jenis iklan,{" "}
              <b>B</b> durasi tayang, <b>C</b> harga, dan <b>D</b> bonus. Seluruh paket dapat digabungkan dengan slot display reguler.
            </p>
            <div className="grid grid-cols-1 gap-4">
              {momentSelected.map(({ pkg, detail }) => (
                <div key={pkg.id} className="overflow-hidden rounded-xl border-2" style={{ borderColor: accent, background: isKids ? "#fffdf8" : "#fbf8f1" }}>
                  <div className="px-3.5 py-2.5" style={{ background: isKids ? "#1f2a44" : "#14120f", color: "#fbf8f1" }}>
                    <p className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[17px] font-semibold uppercase leading-tight tracking-[0.04em]`} style={{ color: isKids ? "#f3d691" : "#d0af62" }}>
                      {detail.heading || pkg.name}
                    </p>
                    {detail.subheading && (
                      <p className="mt-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: isKids ? "#f4e7d2" : "#d0af62", opacity: 0.9 }}>
                        {detail.subheading}
                      </p>
                    )}
                  </div>
                  <div className="grid gap-2 p-3 text-[9.6px] leading-snug">
                    <div className="grid grid-cols-[16px_1fr] gap-1.5">
                      <span className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[15px] font-semibold leading-none`} style={{ color: accent }}>A</span>
                      <div>
                        <p className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: accent }}>Jenis iklan paket</p>
                        <ol className="mt-0.5 space-y-0.5" style={{ color: "#3d3830" }}>
                          {detail.jenis.map((j, i) => (
                            <li key={i} className="flex gap-1">
                              <span className="font-bold" style={{ color: accent }}>{i + 1})</span>
                              <span>{j}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                    <div className="grid grid-cols-[16px_1fr] gap-1.5 border-t pt-1.5" style={{ borderColor: isKids ? "#e9e0cf" : "#ddd2bb" }}>
                      <span className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[15px] font-semibold leading-none`} style={{ color: accent }}>B</span>
                      <div>
                        <p className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: accent }}>Durasi tayang</p>
                        <ul className="mt-0.5 space-y-0.5" style={{ color: "#3d3830" }}>
                          {detail.durasi.map((d, i) => (
                            <li key={i} className="flex gap-1"><span style={{ color: accent }}>•</span><span>{d}</span></li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="grid grid-cols-[16px_1fr] gap-1.5 border-t pt-1.5" style={{ borderColor: isKids ? "#e9e0cf" : "#ddd2bb" }}>
                      <span className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[15px] font-semibold leading-none`} style={{ color: accent }}>C</span>
                      <div>
                        <p className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: accent }}>Harga</p>
                        <p className={`${isKids ? "font-bk-display" : "font-sb-display"} mt-0.5 text-[16px] font-semibold`} style={{ color: ink }}>{detail.harga || formatRp(pkg.price)}</p>
                        {detail.harga && (
                          <p className="text-[8px] italic" style={{ color: "#5f6a7d" }}>Harga paket sudah termasuk seluruh komponen di atas (all in).</p>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-[16px_1fr] gap-1.5 border-t pt-1.5" style={{ borderColor: isKids ? "#e9e0cf" : "#ddd2bb" }}>
                      <span className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[15px] font-semibold leading-none`} style={{ color: accent }}>D</span>
                      <div>
                        <p className="text-[8px] font-extrabold uppercase tracking-[0.18em]" style={{ color: accent }}>Bonus</p>
                        <ol className="mt-0.5 space-y-0.5" style={{ color: "#3d3830" }}>
                          {detail.bonus.map((b, i) => (
                            <li key={i} className="flex gap-1">
                              <span className="font-bold" style={{ color: accent }}>{i + 1})</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {otherMomentPackages.length > 0 && (
              <>
                <SectionTitle tone={tone} no="" title="Paket Momen Lainnya" />
                <p className="mb-2 text-[9px] italic leading-relaxed" style={{ color: "#5f6a7d" }}>
                  Paket musiman lain yang dapat ditambahkan ke penawaran ini — rincian format A–D (jenis iklan, durasi, harga, bonus) tersedia atas permintaan.
                </p>
                <div className="grid grid-cols-2 gap-2 text-[9.5px] leading-snug">
                  {otherMomentPackages.map((p) => {
                    let list: string[] = [];
                    try { list = JSON.parse(p.items || "[]"); } catch { list = []; }
                    return (
                      <div key={p.id} className="rounded-lg border p-2.5" style={{ borderColor: isKids ? "#e0d6c2" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
                        <span className="text-[7.5px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>{p.tier}</span>
                        <p className={`${isKids ? "font-bk-display" : "font-sb-display"} mt-0.5 text-[12.5px] font-semibold`} style={{ color: ink }}>{p.name}</p>
                        <p className="mt-0.5">
                          <span className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[12px] font-bold`} style={{ color: accent }}>{formatRp(p.price)}</span>
                          <span style={{ color: "#5b6478" }}> {p.period}</span>
                        </p>
                        {p.description && <p className="mt-0.5 italic" style={{ color: "#4b5670" }}>{p.description}</p>}
                        {list.length > 0 && (
                          <p className="mt-1" style={{ color: "#3d3830" }}>{list.slice(0, 3).join(" · ")}{list.length > 3 ? " …" : ""}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </>,
        "moment"
      )
    : null;

  // ── HALAMAN 5: RINCIAN PENAWARAN & KETENTUAN
  const offerPage = pageShell(
    <>
      <Kop brand={brand} compact />
      <div className={`px-9 pb-10 pt-5 ${isKids ? "" : "font-sb-body"}`} style={{ color: ink }}>
        <SectionTitle tone={tone} no={momentSelected.length ? "08" : "07"} title="Rincian Penawaran" />
        {items.length > 0 ? (
          <div className="overflow-hidden rounded-lg border" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e" }}>
            <table className="w-full border-collapse text-[10px]">
              <thead>
                <tr style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
                  <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">No</th>
                  <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Item</th>
                  <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Qty</th>
                  <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Harga</th>
                  <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => {
                  const gross = Number(it.qty) * Number(it.price);
                  return (
                    <tr key={i} style={{ borderTop: i ? `1px solid ${isKids ? "#e9e0cf" : "#ddd2bb"}` : "none" }}>
                      <td className="px-2 py-1.5">{i + 1}</td>
                      <td className="px-2 py-1.5 font-semibold">{it.description}</td>
                      <td className="px-2 py-1.5 text-right">{it.qty} {it.unit}</td>
                      <td className="px-2 py-1.5 text-right tabular-nums">{formatRp(it.price)}</td>
                      <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{formatRp(gross)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: `2px solid ${accent}` }}>
                  <td colSpan={4} className="px-2 py-1.5 text-right font-extrabold uppercase tracking-wider">Total (estimasi + PPN)</td>
                  <td className="px-2 py-1.5 text-right text-[12px] font-extrabold tabular-nums">{formatRp(totalSelected)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed p-3 text-[10px] italic" style={{ borderColor: "#c9b88e", color: "#5f5a4c" }}>
            Rincian item belum ditambahkan. Tim redaksi akan menyusun rincian berdasarkan slot/paket yang disepakati.
          </p>
        )}

        <div className="mt-3 grid grid-cols-2 gap-3 text-[10px]">
          <div className="rounded-lg border p-3 leading-relaxed" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: accent }}>Ketentuan Penawaran</p>
            <ul className="mt-1.5 space-y-1" style={{ color: "#3d3830" }}>
              <li>• Periode penayangan: <b>{periode}</b></li>
              <li>• Penawaran berlaku {validity} hari sejak tanggal surat.</li>
              <li>• Pembayaran: <b>{meta.payment_terms || "50% di muka, 50% sebelum penayangan berakhir"}</b>.</li>
              <li>• Harga belum termasuk PPN 11% (bila berlaku).</li>
              <li>• Materi banner JPG/PNG/WebP, sumber maksimal 8 MB, diserahkan paling lambat 3 hari sebelum tayang.</li>
              <li>• Penempatan dikonfirmasi redaksi; tidak ada jaminan impresi, klik, atau jumlah pembaca.</li>
            </ul>
          </div>
          <div className="rounded-lg border p-3 leading-relaxed" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: accent }}>Prinsip &amp; Independensi</p>
            <ul className="mt-1.5 space-y-1" style={{ color: "#3d3830" }}>
              {(isKids
                ? ["Tidak ada profiling anak atau penjualan data peserta.", "Materi harus sesuai ruang pendidikan dan budaya.", "Kemitraan tidak membeli persetujuan karya peserta.", "Redaksi dapat menolak materi yang menyesatkan atau melanggar hak."]
                : ["Setiap konten berbayar diberi label yang jelas.", "Tanpa pop-up, autoplay bersuara, atau penghalang konten.", "Redaksi tetap merdeka; mitra tidak menyetujui isi tulisan redaksi kecuali pada slot Mata Surat.", "Laporan impresi, klik, dan durasi tayang dikirim berkala."]
              ).map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
            {meta.catatan && (
              <div className="mt-2 rounded-md p-2" style={{ background: isKids ? "#f1e7d8" : "#efe9db" }}>
                <span className="font-bold">Catatan: </span>{meta.catatan}
              </div>
            )}
          </div>
        </div>

        <SectionTitle tone={tone} no={momentSelected.length ? "09" : "08"} title="Mari Berdiskusi" />
        <div className="flex items-end justify-between gap-6">
          <div className="text-[10.5px] leading-relaxed" style={{ color: "#3d3830" }}>
            <p className="font-bold" style={{ color: ink }}>{isKids ? "Redaksi Bestari Kids" : "Tim Iklan Swara Bestari"}</p>
            <p>{brand.address}</p>
            <p>Email: {brand.email}</p>
            <p>WhatsApp / Telepon: {brand.phone}</p>
            <p>Situs: {brand.website}</p>
            <p className="mt-1.5 italic" style={{ color: "#5b6478" }}>Mohon cantumkan organisasi, ringkasan kebutuhan, slot pilihan, dan perkiraan periode.</p>
          </div>
          <SignatureBlock brand={brand} place={brand.city || company.city} date={formatDate(doc.doc_date)} />
        </div>

        <div className="mt-4 rounded-lg border border-dashed p-3 text-[9.5px]" style={{ borderColor: isKids ? "#c9a08f" : "#b89e66", color: "#4b5670" }}>
          <p className="font-extrabold uppercase tracking-[0.18em]" style={{ color: accent }}>Lembar Persetujuan Mitra</p>
          <div className="mt-2 grid grid-cols-2 gap-4">
            <div>
              <p>Nama &amp; jabatan: ............................................................</p>
              <p className="mt-2">Instansi: ...........................................................................</p>
            </div>
            <div>
              <p>Tanda tangan &amp; tanggal: ............................................</p>
              <div className="mt-1 h-10 border-b" style={{ borderColor: isKids ? "#1f2a44" : "#8e6a2a" }} />
            </div>
          </div>
        </div>
      </div>
    </>,
    "offer"
  );

  return (
    <>
      {cover}
      {about}
      {mapPage}
      {ratePage}
      {momentPage}
      {offerPage}
    </>
  );
}

function SectionTitle({ tone, no, title }: { tone: "bestari" | "swara"; no?: string; title: string }) {
  const kids = tone === "bestari";
  const accent = kids ? "#a63d28" : "#7d5c22";
  const ink = kids ? "#1f2a44" : "#14120f";
  return (
    <div className="mb-2.5 mt-4 flex items-center gap-2.5 first:mt-0">
      {no ? <span className={`${kids ? "font-bk-display" : "font-sb-display"} text-[20px] font-semibold leading-none`} style={{ color: accent }}>{no}</span> : null}
      <span className="h-px w-6" style={{ background: accent }} />
      <h3 className={`${kids ? "font-bk-display" : "font-sb-display"} text-[15px] font-semibold uppercase tracking-[0.08em]`} style={{ color: ink }}>{title}</h3>
      <span className="h-px flex-1" style={{ background: kids ? "#d9cfbd" : "#c9b88e" }} />
    </div>
  );
}
