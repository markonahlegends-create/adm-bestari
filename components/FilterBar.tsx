"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

export interface FilterField {
  name: string;
  type: "select" | "date" | "month";
  label: string;
  options?: { value: string; label: string }[];
}

export default function FilterBar({ fields, searchPlaceholder = "Cari…", showSearch = true }: { fields?: FilterField[]; searchPlaceholder?: string; showSearch?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");

  useEffect(() => {
    setQ(sp.get("q") ?? "");
  }, [sp]);

  const update = (name: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    router.push(`${pathname}?${next.toString()}`);
  };

  const hasFilters = showSearch || fields?.some((f) => sp.get(f.name));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    update("q", q.trim());
  };

  return (
    <div className="no-print mb-4 flex flex-wrap items-center gap-2">
      {showSearch && (
        <form onSubmit={submit} className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5f6a7d]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-56 rounded-lg border border-[#1f2a44]/15 bg-white py-2 pl-9 pr-8 text-sm outline-none focus:border-[#a63d28]"
          />
          {q && (
            <button type="button" onClick={() => { setQ(""); update("q", ""); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5f6a7d] hover:text-[#1f2a44]">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>
      )}
      {fields?.map((f) =>
        f.type === "select" ? (
          <select key={f.name} value={sp.get(f.name) ?? ""} onChange={(e) => update(f.name, e.target.value)} className="select !w-auto !py-2" aria-label={f.label}>
            <option value="">{f.label}: Semua</option>
            {f.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : f.type === "month" ? (
          <input key={f.name} type="month" value={sp.get(f.name) ?? ""} onChange={(e) => update(f.name, e.target.value)} className="input !w-auto !py-2" aria-label={f.label} />
        ) : (
          <input key={f.name} type="date" value={sp.get(f.name) ?? ""} onChange={(e) => update(f.name, e.target.value)} className="input !w-auto !py-2" aria-label={f.label} />
        )
      )}
      {hasFilters && (
        <button type="button" onClick={() => router.push(pathname)} className="btn btn-ghost btn-sm">
          <X className="h-3.5 w-3.5" /> Reset
        </button>
      )}
    </div>
  );
}
