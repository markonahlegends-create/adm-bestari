import { formatRp } from "@/lib/format";

// Grafik SVG ringan buatan sendiri — tanpa pustaka eksternal

export function BarPairChart({
  data,
  height = 220,
}: {
  data: { label: string; a: number; b: number }[];
  height?: number;
}) {
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  const w = 640;
  const h = height;
  const padL = 8;
  const padB = 28;
  const slot = (w - padL * 2) / Math.max(1, data.length);
  const barW = Math.min(18, slot * 0.28);
  const innerH = h - padB - 12;
  const y = (v: number) => h - padB - (v / max) * innerH;

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="Grafik pendapatan dan beban">
        {[0.25, 0.5, 0.75, 1].map((t) => (
          <line key={t} x1={padL} x2={w - padL} y1={h - padB - t * innerH} y2={h - padB - t * innerH} stroke="rgba(31,42,68,.08)" strokeDasharray="3 4" />
        ))}
        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2;
          return (
            <g key={d.label}>
              <rect x={cx - barW - 2} y={y(d.a)} width={barW} height={Math.max(0, h - padB - y(d.a))} rx="4" fill="#2f6b4a" opacity="0.92" />
              <rect x={cx + 2} y={y(d.b)} width={barW} height={Math.max(0, h - padB - y(d.b))} rx="4" fill="#a63d28" opacity="0.92" />
              <text x={cx} y={h - 8} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#5b6478">
                {d.label}
              </text>
              <title>{`${d.label} — Pendapatan ${formatRp(d.a)} · Beban ${formatRp(d.b)}`}</title>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center gap-5 text-[11px] font-semibold text-[#5b6478]">
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-[#2f6b4a]" /> Pendapatan</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-[#a63d28]" /> Beban</span>
      </div>
    </div>
  );
}

export function LineChart({
  data,
  height = 200,
  tone = "#1f2a44",
  formatter = (v: number) => formatRp(v, { compact: true }),
}: {
  data: { label: string; value: number }[];
  height?: number;
  tone?: string;
  formatter?: (v: number) => string;
}) {
  const w = 640;
  const h = height;
  const padL = 10;
  const padR = 10;
  const padB = 26;
  const padT = 14;
  const max = Math.max(1, ...data.map((d) => d.value));
  const min = Math.min(0, ...data.map((d) => d.value));
  const span = Math.max(1, max - min);
  const x = (i: number) => padL + (data.length <= 1 ? 0 : (i / (data.length - 1)) * (w - padL - padR));
  const y = (v: number) => padT + (1 - (v - min) / span) * (h - padT - padB);
  const points = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  const area = `${padL},${h - padB} ${points} ${w - padR},${h - padB}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="Grafik garis">
      <defs>
        <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tone} stopOpacity="0.22" />
          <stop offset="100%" stopColor={tone} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((t) => (
        <line key={t} x1={padL} x2={w - padR} y1={padT + t * (h - padT - padB)} y2={padT + t * (h - padT - padB)} stroke="rgba(31,42,68,.08)" strokeDasharray="3 4" />
      ))}
      {data.length > 0 && <polygon points={area} fill="url(#lineFill)" />}
      {data.length > 0 && <polyline points={points} fill="none" stroke={tone} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />}
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.value)} r="3.4" fill="#fff" stroke={tone} strokeWidth="2" />
          <title>{`${d.label}: ${formatter(d.value)}`}</title>
          {data.length <= 14 && (
            <text x={x(i)} y={h - 7} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5b6478">
              {d.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function DonutChart({
  slices,
  size = 168,
  centerLabel,
  centerSub,
}: {
  slices: { label: string; value: number; color: string }[];
  size?: number;
  centerLabel?: string;
  centerSub?: string;
}) {
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  const r = 60;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 160 160" width={size} height={size} className="shrink-0" role="img" aria-label="Grafik donat">
        <circle cx="80" cy="80" r={r} fill="none" stroke="#efe9db" strokeWidth="22" />
        {slices.map((s) => {
          const frac = Math.max(0, s.value) / total;
          const dash = frac * c;
          const el = (
            <circle
              key={s.label}
              cx="80"
              cy="80"
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="22"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 80 80)"
              strokeLinecap="butt"
            >
              <title>{`${s.label}: ${formatRp(s.value)}`}</title>
            </circle>
          );
          offset += dash;
          return el;
        })}
        <text x="80" y="76" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1f2a44">
          {centerLabel}
        </text>
        <text x="80" y="94" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#5b6478">
          {centerSub}
        </text>
      </svg>
      <ul className="space-y-1.5 text-xs">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            <span className="font-semibold text-[#1f2a44]">{s.label}</span>
            <span className="ml-auto pl-3 text-[#5b6478]">{Math.round((Math.max(0, s.value) / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
