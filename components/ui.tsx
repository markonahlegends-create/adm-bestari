import Link from "next/link";
import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function PageHeader({
  title,
  desc,
  actions,
  children,
  hideTitle = false,
}: {
  title: string;
  desc?: string;
  actions?: ReactNode;
  children?: ReactNode;
  /** Sembunyikan judul & deskripsi bila halaman sudah memakai <PageTop> (menghindari judul ganda). */
  hideTitle?: boolean;
}) {
  if (hideTitle) {
    const hasDesc = Boolean(desc && desc.trim());
    if (!hasDesc && !actions && !children) return null;
    return (
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        {hasDesc && <p className="max-w-2xl text-sm text-[#5b6478]">{desc}</p>}
        {children}
        {actions && <div className="no-print ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    );
  }
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#1f2a44]">{title}</h2>
        {desc && <p className="mt-1 max-w-2xl text-sm text-[#5b6478]">{desc}</p>}
        {children}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "navy",
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "navy" | "brand" | "gold" | "green" | "rose" | "sky";
  href?: string;
}) {
  const tones: Record<string, string> = {
    navy: "from-[#1f2a44] to-[#2a3858] text-[#fbf8f1]",
    brand: "from-[#a63d28] to-[#b0472f] text-[#fff6ef]",
    gold: "from-[#b08736] to-[#d0af62] text-[#2a1f0a]",
    green: "from-[#2f6b4a] to-[#357a55] text-[#f2fbf5]",
    rose: "from-[#b42318] to-[#bf3a2f] text-[#fff4f2]",
    sky: "from-[#2f6690] to-[#39719c] text-[#f2f8fd]",
  };
  const inner = (
    <div className={`card relative overflow-hidden border-0 bg-gradient-to-br p-4 ${tones[tone]}`}>
      <div className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em]">{label}</p>
          <p className="mt-1.5 truncate text-[22px] font-extrabold leading-none tracking-tight">{value}</p>
          {hint && <p className="mt-1.5 text-[11px] leading-snug">{hint}</p>}
        </div>
        {icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15">{icon}</span>}
      </div>
    </div>
  );
  return href ? <Link href={href} className="block transition hover:-translate-y-0.5">{inner}</Link> : inner;
}

export function EmptyState({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1f2a44]/15 bg-white/50 px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-[#f1ebdd] text-[#7d5c22]">
        <Inbox className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-bold text-[#1f2a44]">{title}</p>
      {desc && <p className="mt-1 max-w-sm text-xs text-[#5b6478]">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  desc,
  actions,
  children,
  className = "",
}: {
  title?: string;
  desc?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1f2a44]/8 px-5 py-3.5">
          <div>
            {title && <h3 className="text-sm font-extrabold text-[#1f2a44]">{title}</h3>}
            {desc && <p className="text-xs text-[#5b6478]">{desc}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
