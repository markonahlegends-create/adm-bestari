"use client";

import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";

export interface ReportField {
  name: string;
  label: string;
  type: "month" | "date" | "select";
  value: string;
  options?: { value: string; label: string }[];
}

export default function ReportPeriod({ fields, path }: { fields: ReportField[]; path: string }) {
  const router = useRouter();
  const go = (name: string, value: string) => {
    const sp = new URLSearchParams();
    for (const f of fields) sp.set(f.name, f.name === name ? value : f.value);
    router.push(`${path}?${sp.toString()}`);
  };
  return (
    <div className="no-print flex flex-wrap items-end gap-2 rounded-xl border border-[#1f2a44]/8 bg-white/70 p-3">
      {fields.map((f) => (
        <div key={f.name}>
          <label className="label">{f.label}</label>
          {f.type === "select" ? (
            <select className="select !w-auto !py-2" value={f.value} onChange={(e) => go(f.name, e.target.value)}>
              {(f.options || []).map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
            </select>
          ) : (
            <input type={f.type} className="input !w-auto !py-2" value={f.value} onChange={(e) => go(f.name, e.target.value)} />
          )}
        </div>
      ))}
      <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm ml-auto">
        <Printer className="h-4 w-4" /> Cetak
      </button>
    </div>
  );
}
