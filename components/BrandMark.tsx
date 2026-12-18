// Logo & ornamen SVG untuk kedua brand: Bestari Kids (daun & terracotta) dan Swara Bestari (heksagon, buku, gelombang suara)

export function BestariKidsMark({ size = 40, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} role="img" aria-label="Bestari Kids">
      <defs>
        <linearGradient id="bkLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c66b4f" />
          <stop offset="100%" stopColor="#a63d28" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="46" r="3.2" fill="#1f2a44" />
      {/* daun tengah */}
      <path d="M32 44C32 26 36 14 44 8c1 12-2 26-12 36Z" fill="url(#bkLeaf)" />
      {/* daun kiri */}
      <path d="M32 46C30 32 24 24 14 20c1 11 6 20 18 26Z" fill="#2f6b4a" />
      {/* daun kanan */}
      <path d="M32 46c2-10 8-17 18-20-2 10-8 17-18 20Z" fill="#e3a72f" />
      {/* tulang daun */}
      <path d="M32 42c0-10 3-20 9-28M31 42c-2-8-6-14-13-18M34 44c3-7 8-12 14-14" stroke="#fbf7f0" strokeWidth="1.3" fill="none" strokeLinecap="round" opacity=".7" />
      <circle cx="16" cy="16" r="1.6" fill="#e3a72f" />
      <circle cx="49" cy="20" r="1.3" fill="#2f6690" />
    </svg>
  );
}

export function SwaraBestariMark({ size = 40, className = "", tone = "#d0af62" }: { size?: number; className?: string; tone?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} role="img" aria-label="Swara Bestari">
      <path d="M32 3.5 57 18v28L32 60.5 7 46V18Z" fill="none" stroke={tone} strokeWidth="1.6" />
      <path d="M32 8.7 52.7 20.6v22.8L32 55.3 11.3 43.4V20.6Z" fill="none" stroke={tone} strokeWidth="0.8" opacity=".55" />
      {/* gelombang suara */}
      <g stroke={tone} strokeWidth="1.5" strokeLinecap="round">
        <path d="M32 15v13" />
        <path d="M28 19v7M36 19v7" opacity=".85" />
        <path d="M24.5 22v3.5M39.5 22v3.5" opacity=".65" />
        <path d="M21.5 23.5v1.6M42.5 23.5v1.6" opacity=".45" />
      </g>
      {/* buku terbuka */}
      <path d="M12.5 40c6-1 13 1 19.5 6 6.5-5 13.5-7 19.5-6" fill="none" stroke={tone} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12.5 40c6-4.5 13.5-3 19.5 6-6.5-3.2-13-4-19.5-2.2Z" fill={tone} opacity=".9" />
      <path d="M51.5 40c-6-4.5-13.5-3-19.5 6 6.5-3.2 13-4 19.5-2.2Z" fill={tone} opacity=".9" />
      <path d="M32 46v-5" stroke={tone} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
