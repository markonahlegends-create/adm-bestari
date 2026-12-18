// Format utilitas angka, tanggal, dan teks Indonesia

export function formatRp(n: number | string | null | undefined, opts: { compact?: boolean } = {}): string {
  const num = Number(n) || 0;
  if (opts.compact) {
    const abs = Math.abs(num);
    if (abs >= 1_000_000_000) return `Rp ${round2(num / 1_000_000_000).toLocaleString("id-ID")} M`;
    if (abs >= 1_000_000) return `Rp ${round2(num / 1_000_000).toLocaleString("id-ID")} jt`;
    if (abs >= 1_000) return `Rp ${round2(num / 1_000).toLocaleString("id-ID")} rb`;
  }
  const sign = num < 0 ? "-" : "";
  return `${sign}Rp ${Math.abs(Math.round(num)).toLocaleString("id-ID")}`;
}

function round2(n: number) {
  return Math.round(n * 10) / 10;
}

export function formatNumber(n: number | string | null | undefined): string {
  return (Number(n) || 0).toLocaleString("id-ID");
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return "-";
  const dt = new Date(d.length <= 10 ? `${d}T00:00:00` : d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function formatDateShort(d: string | null | undefined): string {
  if (!d) return "-";
  const dt = new Date(d.length <= 10 ? `${d}T00:00:00` : d);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

export function todayISO(): string {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 10);
}

export function addDaysISO(base: string, days: number): string {
  const dt = new Date(`${base}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function addMonthsISO(base: string, months: number): string {
  const dt = new Date(`${base}T00:00:00`);
  const day = dt.getDate();
  dt.setMonth(dt.getMonth() + months);
  if (dt.getDate() < day) dt.setDate(0);
  return dt.toISOString().slice(0, 10);
}

const TERBILANG = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];

function terbilangInt(n: number): string {
  if (n < 0) return "minus " + terbilangInt(-n);
  if (n < 12) return TERBILANG[n];
  if (n < 20) return `${terbilangInt(n - 10)} belas`;
  if (n < 100) return `${terbilangInt(Math.floor(n / 10))} puluh ${terbilangInt(n % 10)}`.replace(/ nol$/, "");
  if (n < 200) return `seratus ${terbilangInt(n - 100)}`.replace(/ nol$/, "");
  if (n < 1000) return `${terbilangInt(Math.floor(n / 100))} ratus ${terbilangInt(n % 100)}`.replace(/ nol$/, "");
  if (n < 2000) return `seribu ${terbilangInt(n - 1000)}`.replace(/ nol$/, "");
  if (n < 1_000_000) return `${terbilangInt(Math.floor(n / 1000))} ribu ${terbilangInt(n % 1000)}`.replace(/ nol$/, "");
  if (n < 1_000_000_000) return `${terbilangInt(Math.floor(n / 1_000_000))} juta ${terbilangInt(n % 1_000_000)}`.replace(/ nol$/, "");
  if (n < 1_000_000_000_000) return `${terbilangInt(Math.floor(n / 1_000_000_000))} miliar ${terbilangInt(n % 1_000_000_000)}`.replace(/ nol$/, "");
  return `${terbilangInt(Math.floor(n / 1_000_000_000_000))} triliun ${terbilangInt(n % 1_000_000_000_000)}`.replace(/ nol$/, "");
}

export function terbilang(n: number | string | null | undefined): string {
  const num = Math.round(Number(n) || 0);
  if (num === 0) return "Nol Rupiah";
  const words = terbilangInt(num).replace(/\s+/g, " ").trim();
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} Rupiah`;
}

export function docStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Draft",
    terkirim: "Terkirim",
    sebagian: "Dibayar Sebagian",
    lunas: "Lunas",
    jatuh_tempo: "Jatuh Tempo",
    disetujui: "Disetujui",
    ditolak: "Ditolak",
    dikirim: "Dikirim",
    diterima: "Diterima",
    berjalan: "Berjalan",
    selesai: "Selesai",
    batal: "Batal",
  };
  return map[status] ?? status;
}

export function docStatusClass(status: string): string {
  switch (status) {
    case "lunas":
    case "disetujui":
    case "selesai":
    case "diterima":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "sebagian":
    case "terkirim":
    case "berjalan":
    case "dikirim":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "jatuh_tempo":
    case "ditolak":
    case "batal":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    default:
      return "bg-slate-100 text-slate-600 ring-slate-200";
  }
}

export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
