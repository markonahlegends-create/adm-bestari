// Utilitas tanggal & periode laporan

export interface Period {
  from: string;
  to: string;
}

export function monthPeriod(ym: string): Period {
  const [y, m] = ym.split("-").map(Number);
  const from = `${y}-${String(m).padStart(2, "0")}-01`;
  const last = new Date(y, m, 0).getDate();
  return { from, to: `${y}-${String(m).padStart(2, "0")}-${String(last).padStart(2, "0")}` };
}

export function yearPeriod(y: number): Period {
  return { from: `${y}-01-01`, to: `${y}-12-31` };
}

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function addMonths(date: string, months: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

export function monthEnd(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}

export function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export function listMonths(from: string, to: string): string[] {
  const out: string[] = [];
  let cur = from.slice(0, 7);
  const end = to.slice(0, 7);
  let guard = 0;
  while (cur <= end && guard++ < 240) {
    out.push(cur);
    const [y, m] = cur.split("-").map(Number);
    const next = new Date(Date.UTC(y, m, 1));
    cur = next.toISOString().slice(0, 7);
  }
  return out;
}
