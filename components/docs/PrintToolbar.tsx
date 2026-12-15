"use client";

import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";

export default function PrintToolbar({ backHref, backLabel = "Kembali", title, children }: { backHref: string; backLabel?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="no-print sticky top-0 z-40 border-b border-[#1f2a44]/10 bg-[#fbf7f0]/95 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-3 lg:px-7">
        <Link href={backHref} className="btn btn-ghost btn-sm">
          <ArrowLeft className="h-4 w-4" /> {backLabel}
        </Link>
        <p className="min-w-0 flex-1 truncate text-sm font-extrabold text-[#1f2a44]">{title}</p>
        {children}
        <button type="button" onClick={() => window.print()} className="btn btn-brand btn-sm">
          <Printer className="h-4 w-4" /> Cetak / Simpan PDF
        </button>
      </div>
    </div>
  );
}
