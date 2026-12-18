import type { Brand } from "@/lib/types";
import { BestariKidsMark, SwaraBestariMark } from "@/components/BrandMark";

// ═══════════════════════════════════════════════════════════════
//  KOP SURAT — Bestari Kids & Swara Bestari
//  Masing-masing punya ciri artistik sendiri:
//   • Bestari Kids: kertas krem, garland daun & matahari, Fraunces,
//     aksen terracotta–kunyit–hijau daun–biru langit.
//   • Swara Bestari: gading & emas antik, emblem heksagon-buku-gelombang,
//     Bodoni Moda, garis rambut ganda dan ornamen belah ketupat.
// ═══════════════════════════════════════════════════════════════

function splitContact(brand: Brand) {
  return [brand.website.replace(/^https?:\/\//, ""), brand.email, brand.phone, brand.address].filter(Boolean);
}

export function KopBestariKids({ brand, compact = false }: { brand: Brand; compact?: boolean }) {
  return (
    <header className="relative overflow-hidden" style={{ background: "#fbf7f0" }}>
      {/* Garlands dekoratif */}
      <svg viewBox="0 0 800 64" preserveAspectRatio="none" className="block h-[46px] w-full" aria-hidden="true">
        <defs>
          <linearGradient id="bkTopWash" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#f4e7d2" />
            <stop offset="0.5" stopColor="#fbf7f0" />
            <stop offset="1" stopColor="#f4e7d2" />
          </linearGradient>
        </defs>
        <rect width="800" height="64" fill="url(#bkTopWash)" />
        {/* lengkung utama */}
        <path d="M-10 46 C 120 6, 260 6, 400 34 S 690 62, 810 22" fill="none" stroke="#a63d28" strokeWidth="1.6" opacity=".75" />
        <path d="M-10 56 C 130 22, 280 20, 400 46 S 680 70, 810 36" fill="none" stroke="#e3a72f" strokeWidth="1.3" opacity=".8" />
        {/* daun-daun kecil sepanjang lengkung */}
        {[
          [70, 30, -22, "#a63d28"], [130, 18, -8, "#2f6b4a"], [196, 13, 6, "#e3a72f"],
          [262, 14, 14, "#2f6690"], [330, 21, 22, "#a63d28"], [400, 34, 0, "#2f6b4a"],
          [470, 45, -14, "#e3a72f"], [540, 52, -20, "#a63d28"], [612, 55, -6, "#2f6690"],
          [684, 50, 10, "#2f6b4a"], [750, 38, 20, "#e3a72f"],
        ].map(([x, y, rot, c], i) => (
          <ellipse key={i} cx={Number(x)} cy={Number(y)} rx="13" ry="4.2" fill={String(c)} opacity=".82" transform={`rotate(${rot} ${x} ${y})`} />
        ))}
        {/* bunga matahari kecil */}
        <g transform="translate(24 24)">
          <circle r="5.2" fill="#e3a72f" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <ellipse key={a} cx="0" cy="-9.5" rx="2.6" ry="5" fill="#f0b93b" transform={`rotate(${a})`} opacity=".9" />
          ))}
          <circle r="3.6" fill="#8a5a1a" />
        </g>
        <g transform="translate(776 30) scale(.82)">
          <circle r="5.2" fill="#e3a72f" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <ellipse key={a} cx="0" cy="-9.5" rx="2.6" ry="5" fill="#f0b93b" transform={`rotate(${a})`} opacity=".9" />
          ))}
          <circle r="3.6" fill="#8a5a1a" />
        </g>
        {/* titik konfeti */}
        {[[320, 42], [360, 50], [440, 54], [520, 60], [600, 62], [150, 38], [240, 34]].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="1.6" fill={i % 2 ? "#a63d28" : "#2f6690"} opacity=".55" />
        ))}
      </svg>

      <div className="relative flex items-center gap-4 px-9 pb-3 pt-1">
        <div className="shrink-0 rounded-full" style={{ boxShadow: "0 0 0 1.5px rgba(166,61,40,.28), 0 0 0 5px rgba(227,167,47,.14)" }}>
          <BestariKidsMark size={compact ? 52 : 64} className="rounded-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-bk-display flex items-baseline gap-2 leading-none">
            <span className="text-[31px] font-semibold tracking-[-0.035em]" style={{ color: "#1f2a44" }}>
              Bestari
            </span>
            <span className="font-bk-display text-[31px] font-medium italic tracking-[-0.03em]" style={{ color: "#a63d28" }}>
              Kids
            </span>
            <span className="ml-1 hidden rounded-full px-2 py-[3px] text-[8.5px] font-extrabold uppercase tracking-[0.18em] sm:inline-block" style={{ background: "#1f2a44", color: "#f3d691" }}>
              Sejak {brand.established || "2026"}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span className="inline-block h-px w-6" style={{ background: "#a63d28" }} />
            <p className="text-[9.5px] font-extrabold uppercase tracking-[0.34em]" style={{ color: "#a63d28" }}>
              Seni · Cerita · Budaya
            </p>
            <span className="inline-block h-px w-10" style={{ background: "#e3a72f" }} />
          </div>
          {!compact && (
            <p className="mt-1 max-w-[300px] text-[9.5px] leading-snug" style={{ color: "#55607a" }}>
              Majalah digital seni, sastra, dan budaya anak — ruang apresiasi karya dan kreativitas peserta didik.
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[8px] font-extrabold uppercase tracking-[0.2em]" style={{ color: "#5f6a7d" }}>
            Redaksi
          </p>
          {splitContact(brand).slice(0, 3).map((line) => (
            <p key={line} className="text-[9.5px] font-semibold leading-[1.55]" style={{ color: "#1f2a44" }}>
              {line}
            </p>
          ))}
        </div>
      </div>

      {/* Garis ganda bawah kop */}
      <div className="relative px-9">
        <div className="flex items-center gap-2">
          <span className="h-[3px] flex-1 rounded-full" style={{ background: "#1f2a44" }} />
          <svg width="74" height="12" viewBox="0 0 74 12" aria-hidden="true">
            <path d="M2 6 H22" stroke="#a63d28" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M74 6 H52" stroke="#a63d28" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="37" cy="6" r="4.6" fill="#e3a72f" />
            <circle cx="37" cy="6" r="1.8" fill="#a63d28" />
            <path d="M28 6 C 31 1.5, 34 1.5, 37 6 C 40 10.5, 43 10.5, 46 6" fill="none" stroke="#2f6b4a" strokeWidth="1.3" />
          </svg>
          <span className="h-[3px] flex-1 rounded-full" style={{ background: "#1f2a44" }} />
        </div>
        <div className="mt-0.5 h-px w-full" style={{ background: "#a63d28", opacity: 0.65 }} />
      </div>
    </header>
  );
}

export function KopSwaraBestari({ brand, compact = false }: { brand: Brand; compact?: boolean }) {
  return (
    <header className="relative overflow-hidden" style={{ background: "#f4efe4" }}>
      {/* Bingkai rambut emas + ornamen */}
      <div className="relative px-8 pt-5">
        <div className="flex items-center gap-2">
          <span className="h-px flex-1" style={{ background: "linear-gradient(90deg, transparent, #b08736)" }} />
          <svg width="20" height="10" viewBox="0 0 20 10" aria-hidden="true">
            <path d="M10 1 L15 5 L10 9 L5 5 Z" fill="#b08736" />
          </svg>
          <span className="h-px flex-1" style={{ background: "linear-gradient(90deg, #b08736, transparent)" }} />
        </div>
      </div>

      <div className="relative flex items-center gap-5 px-9 pb-3 pt-1">
        <div className="shrink-0">
          <SwaraBestariMark size={compact ? 56 : 70} tone="#a57c2c" />
        </div>

        <div className="min-w-0 flex-1 text-center">
          <p className="font-sb-sans text-[8px] font-semibold uppercase tracking-[0.44em]" style={{ color: "#7d5c22" }}>
            Majalah Digital Seni, Kebudayaan &amp; Pemikiran
          </p>
          <h1 className="font-sb-display mt-1 text-[37px] font-semibold uppercase leading-none tracking-[0.13em]" style={{ color: "#7d5c22" }}>
            Swara Bestari
          </h1>
          <div className="mx-auto mt-1.5 flex w-fit items-center gap-2.5">
            <span className="h-px w-10" style={{ background: "#b08736" }} />
            <p className="font-sb-sans text-[9px] font-medium uppercase tracking-[0.34em]" style={{ color: "#14120f" }}>
              {brand.tagline || "Suara yang Menjaga Ingatan"}
            </p>
            <span className="h-px w-10" style={{ background: "#b08736" }} />
          </div>
          {!compact && (
            <p className="font-sb-body mx-auto mt-1 max-w-[340px] text-[9.5px] italic leading-snug" style={{ color: "#6b6152" }}>
              Membaca yang tersisa, merawat yang belum selesai.
            </p>
          )}
        </div>

        <div className="shrink-0 text-right">
          <p className="font-sb-sans text-[7.5px] font-semibold uppercase tracking-[0.26em]" style={{ color: "#7d5c22" }}>
            Sekretariat Redaksi
          </p>
          {splitContact(brand).slice(0, 3).map((line) => (
            <p key={line} className="font-sb-sans text-[9px] font-medium leading-[1.6] tracking-[0.02em]" style={{ color: "#14120f" }}>
              {line}
            </p>
          ))}
        </div>
      </div>

      {/* Garis ganda emas dengan ornamen tengah */}
      <div className="relative px-8 pb-1.5">
        <div className="relative flex items-center">
          <span className="h-[1.5px] flex-1" style={{ background: "#8e6a2a" }} />
          <span className="mx-1 h-px w-8" style={{ background: "#b08736" }} />
          <svg width="96" height="14" viewBox="0 0 96 14" aria-hidden="true">
            <path d="M48 1 L54 7 L48 13 L42 7 Z" fill="none" stroke="#8e6a2a" strokeWidth="1.1" />
            <circle cx="48" cy="7" r="1.8" fill="#b08736" />
            <path d="M8 7 H36 M60 7 H88" stroke="#b08736" strokeWidth="1" />
            <circle cx="36" cy="7" r="1.2" fill="#8e6a2a" />
            <circle cx="60" cy="7" r="1.2" fill="#8e6a2a" />
          </svg>
          <span className="mx-1 h-px w-8" style={{ background: "#b08736" }} />
          <span className="h-[1.5px] flex-1" style={{ background: "#8e6a2a" }} />
        </div>
        <div className="mt-[3px] h-px w-full" style={{ background: "#b08736", opacity: 0.55 }} />
      </div>
    </header>
  );
}

export function Kop({ brand, compact = false }: { brand: Brand; compact?: boolean }) {
  return brand.key === "swara-bestari" ? <KopSwaraBestari brand={brand} compact={compact} /> : <KopBestariKids brand={brand} compact={compact} />;
}

// Nama penandatangan yang memakai berkas tanda tangan pindaian (huruf kecil).
const DIRECTOR_SIGNATURE_NAMES = ["indra kusumah"];

// Tanda tangan + cap (dipakai di surat, invoice, kuitansi, proposal)
export function SignatureBlock({
  brand,
  signerName,
  signerTitle,
  place,
  date,
  showStamp = true,
  compact = false,
}: {
  brand: Brand;
  signerName?: string;
  signerTitle?: string;
  place?: string;
  date?: string;
  showStamp?: boolean;
  compact?: boolean;
}) {
  const isKids = brand.key !== "swara-bestari";
  const name = signerName || brand.signerName;
  const title = signerTitle || brand.signerTitle;
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const seal = isKids ? "#a63d28" : "#8e6a2a";
  // Tanda tangan pindaian Direktur Utama dipakai bila penandatangan adalah beliau.
  const useDirectorSign = DIRECTOR_SIGNATURE_NAMES.includes(name.trim().toLowerCase());
  return (
    <div className="relative inline-block text-center" style={{ minWidth: compact ? 168 : 208 }}>
      {place && date && (
        <p className={`${isKids ? "" : "font-sb-body"} mb-1 text-[10px]`} style={{ color: "#4b5670" }}>
          {place}, {date}
        </p>
      )}
      <p className={`text-[10px] font-semibold ${isKids ? "" : "font-sb-sans"}`} style={{ color: "#4b5670" }}>
        {title}
      </p>
      <div className="relative mx-auto" style={{ height: compact ? 58 : 72, width: compact ? 150 : 180 }}>
        {showStamp && (
          <svg viewBox="0 0 100 100" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" width={compact ? 70 : 84} height={compact ? 70 : 84} aria-hidden="true" style={{ opacity: 0.78 }}>
            <defs>
              <path id="sealArc" d="M 50 50 m -34 0 a 34 34 0 1 1 68 0 a 34 34 0 1 1 -68 0" />
            </defs>
            <circle cx="50" cy="50" r="38" fill="none" stroke={seal} strokeWidth="1.6" />
            <circle cx="50" cy="50" r="33" fill="none" stroke={seal} strokeWidth="0.8" strokeDasharray="2 2.5" />
            <text fontSize="7.2" fontWeight="800" letterSpacing="1.6" fill={seal}>
              <textPath href="#sealArc" startOffset="2%">
                {isKids ? "★ BESTARI KIDS ★ REDAKSI ★" : "◆ SWARA BESTARI ◆ REDAKSI ◆"}
              </textPath>
            </text>
            {isKids ? (
              <g transform="translate(36 40)" fill={seal}>
                <path d="M14 20C14 10 16 4 21 1c.6 6-1 13-7 19Z" />
                <path d="M14 21c-1-6-5-10-10-12 1 6 4 11 10 12Z" opacity=".8" />
                <path d="M14 21c1-5 5-9 11-10-2 5-6 9-11 10Z" opacity=".8" />
              </g>
            ) : (
              <g transform="translate(50 50)" stroke={seal} fill="none" strokeWidth="1.4">
                <path d="M0 -16 L13 -8 V8 L0 16 L-13 8 V-8 Z" />
                <path d="M0 -9 V0 M-7 4 c4-3 9-2 13 3 M7 4 c-4-3-9-2-13 3 M0 4 v5" strokeLinecap="round" />
              </g>
            )}
            <text x="50" y="86" textAnchor="middle" fontSize="6.2" fontWeight="700" fill={seal}>
              {isKids ? "CILEGON • BANTEN" : "CILEGON • BANTEN"}
            </text>
          </svg>
        )}
        {useDirectorSign ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/signatures/ttd-direktur.png"
            alt={`Tanda tangan ${name}`}
            className="absolute inset-0 h-full w-full object-contain"
          />
        ) : (
          <svg viewBox="0 0 180 72" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path
              d="M18 50 C 30 22, 40 16, 50 30 C 56 40, 60 46, 68 34 C 74 24, 78 20, 84 34 C 90 48, 98 50, 106 38 C 114 26, 122 24, 132 38 C 140 50, 152 46, 164 30"
              fill="none"
              stroke={ink}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity=".9"
            />
            <path d="M52 56 C 88 62, 128 56, 160 48" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" opacity=".55" />
          </svg>
        )}
      </div>
      <p className={`text-[12px] font-bold ${isKids ? "font-bk-display" : "font-sb-display"}`} style={{ color: ink, textDecoration: "underline", textUnderlineOffset: 3 }}>
        {name}
      </p>
      <p className="text-[9.5px]" style={{ color: "#5b6478" }}>
        {title}
      </p>
      {!isKids && <span className="mt-1 block h-px w-14 mx-auto" style={{ background: accent }} />}
    </div>
  );
}
