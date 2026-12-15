"use client";

import { useRouter } from "next/navigation";
import { Plus, Search, LogOut, FileText, Users, Mail, ReceiptText, FileSignature, Bell } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { logoutAction } from "@/app/actions/auth";

interface TopbarProps {
  title: string;
  subtitle?: string;
  user: { name: string; role: string; username?: string };
  searchPlaceholder?: string;
}

const QUICK_LINKS = [
  { href: "/invoice/baru", label: "Buat Invoice", icon: FileText },
  { href: "/penawaran/baru", label: "Buat Penawaran", icon: FileSignature },
  { href: "/kuitansi/baru", label: "Buat Kuitansi", icon: ReceiptText },
  { href: "/surat/baru", label: "Buat Surat", icon: Mail },
  { href: "/kontak/baru", label: "Tambah Kontak", icon: Users },
];

export default function Topbar({ title, subtitle, user, searchPlaceholder = "Cari di aplikasi…" }: TopbarProps) {
  const router = useRouter();
  const [quickOpen, setQuickOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setQuickOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/cari?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#1f2a44]/8 bg-[#fbf7f0]/90 backdrop-blur-lg">
      <div className="flex items-center gap-3 px-4 py-3 pl-16 lg:px-7 lg:pl-7">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[19px] font-extrabold leading-tight tracking-tight text-[#1f2a44]">{title}</h1>
          {subtitle && <p className="truncate text-xs text-[#6b7488]">{subtitle}</p>}
        </div>

        <form onSubmit={submit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8d97ab]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-56 rounded-full border border-[#1f2a44]/12 bg-white/80 py-2 pl-9 pr-3 text-sm outline-none transition focus:w-72 focus:border-[#a63d28] focus:bg-white"
          />
        </form>

        <div className="relative" ref={ref}>
          <button
            type="button"
            onClick={() => setQuickOpen((v) => !v)}
            className="btn btn-brand btn-sm"
            aria-label="Buat baru"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Buat Baru</span>
          </button>
          {quickOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-[#1f2a44]/10 bg-white shadow-xl">
              {QUICK_LINKS.map((l) => {
                const Icon = l.icon;
                return (
                  <button
                    key={l.href}
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      router.push(l.href);
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-semibold text-[#1f2a44] hover:bg-[#f6f2e9]"
                  >
                    <Icon className="h-4 w-4 text-[#a63d28]" />
                    {l.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="grid h-9 w-9 place-items-center rounded-full border border-[#1f2a44]/10 bg-white text-[#1f2a44]" title="Notifikasi sistem aktif">
            <Bell className="h-4 w-4" />
          </span>
        </div>

        <div className="flex items-center gap-2 border-l border-[#1f2a44]/10 pl-3">
          <div className="hidden text-right sm:block">
            <p className="text-[13px] font-bold leading-tight text-[#1f2a44]">{user.name}</p>
            <p className="text-[11px] text-[#6b7488]">{user.role === "super_admin" ? "Super Admin" : user.role === "admin" ? "Admin" : "Staf"}</p>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="grid h-9 w-9 place-items-center rounded-full border border-[#1f2a44]/10 bg-white text-[#5b6478] transition hover:border-rose-300 hover:text-rose-600" title="Keluar">
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
