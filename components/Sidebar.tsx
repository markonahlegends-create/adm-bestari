"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  FileText,
  ReceiptText,
  ClipboardList,
  Truck,
  FileSignature,
  ShoppingCart,
  Wallet,
  BookOpen,
  Scale,
  Landmark,
  PieChart,
  ScrollText,
  FileBarChart,
  Users,
  Package,
  Megaphone,
  Mail,
  Settings,
  ChevronDown,
  Menu,
  X,
  Building2,
  UserCog,
  Database,
  BadgePercent,
  HandCoins,
  Boxes,
  NotebookPen,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}
interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Utama",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Penjualan",
    items: [
      { href: "/invoice", label: "Invoice", icon: FileText },
      { href: "/penawaran", label: "Penawaran (Quote)", icon: FileSignature },
      { href: "/kuitansi", label: "Kuitansi", icon: ReceiptText },
      { href: "/nota", label: "Nota", icon: ClipboardList },
      { href: "/surat-jalan", label: "Surat Jalan", icon: Truck },
    ],
  },
  {
    label: "Pembelian",
    items: [
      { href: "/pembelian", label: "Faktur Pembelian", icon: ShoppingCart },
      { href: "/pembelian/pesanan", label: "Pesanan Pembelian (PO)", icon: ClipboardList },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { href: "/keuangan/transaksi", label: "Transaksi Kas & Bank", icon: Wallet },
      { href: "/keuangan/akun", label: "Bagan Akun (COA)", icon: BookOpen },
      { href: "/keuangan/jurnal", label: "Jurnal Umum", icon: NotebookPen },
      { href: "/keuangan/aset", label: "Aset Tetap", icon: Landmark },
      { href: "/keuangan/pajak", label: "Pajak", icon: BadgePercent },
    ],
  },
  {
    label: "Laporan",
    items: [
      { href: "/laporan", label: "Ringkasan Laporan", icon: PieChart },
      { href: "/laporan/laba-rugi", label: "Laba Rugi", icon: FileBarChart },
      { href: "/laporan/neraca", label: "Neraca", icon: Scale },
      { href: "/laporan/arus-kas", label: "Arus Kas", icon: HandCoins },
      { href: "/laporan/buku-besar", label: "Buku Besar", icon: ScrollText },
      { href: "/laporan/neraca-saldo", label: "Neraca Saldo", icon: ScrollText },
      { href: "/laporan/piutang", label: "Piutang Usaha", icon: ReceiptText },
      { href: "/laporan/utang", label: "Utang Usaha", icon: ShoppingCart },
    ],
  },
  {
    label: "Administrasi",
    items: [
      { href: "/surat", label: "Surat-Menyurat", icon: Mail },
      { href: "/proposal", label: "Proposal Penawaran", icon: FileSignature },
      { href: "/iklan", label: "Media & Slot Iklan", icon: Megaphone },
      { href: "/kontak", label: "Kontak", icon: Users },
      { href: "/produk", label: "Produk & Layanan", icon: Package },
    ],
  },
  {
    label: "Pengaturan",
    items: [
      { href: "/pengaturan/perusahaan", label: "Profil Perusahaan", icon: Building2 },
      { href: "/pengaturan/brand", label: "Profil Brand & Kop", icon: Settings },
      { href: "/pengaturan/pengguna", label: "Pengguna", icon: UserCog },
      { href: "/pengaturan/data", label: "Data & Cadangan", icon: Database },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/laporan") return pathname === "/laporan";
  if (href === "/pembelian") return pathname === "/pembelian";
  if (href === "/pembelian/pesanan") return pathname.startsWith("/pembelian/pesanan");
  if (href === "/keuangan/transaksi") return pathname.startsWith("/keuangan/transaksi") || pathname === "/keuangan";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Sidebar({ user }: { user: { name: string; role: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const nav = (
    <nav className="thin-scroll flex-1 space-y-4 overflow-y-auto px-3 pb-6">
      {NAV_GROUPS.map((g) => {
        const isCollapsed = collapsed[g.label];
        return (
          <div key={g.label}>
            <button
              type="button"
              onClick={() => setCollapsed((c) => ({ ...c, [g.label]: !c[g.label] }))}
              className="flex w-full items-center justify-between px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8d97ab] hover:text-[#e1c577]"
            >
              {g.label}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? "-rotate-90" : ""}`} />
            </button>
            {!isCollapsed && (
              <ul className="mt-0.5 space-y-0.5">
                {g.items.map((it) => {
                  const active = isActive(pathname, it.href);
                  const Icon = it.icon;
                  return (
                    <li key={it.href}>
                      <Link
                        href={it.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[13px] font-semibold transition ${
                          active
                            ? "bg-[#e3a72f] text-[#1f2a44] shadow-[0_8px_20px_-10px_rgba(227,167,47,.9)]"
                            : "text-[#c3cbdc] hover:bg-white/8 hover:text-[#fbf8f1]"
                        }`}
                      >
                        <Icon className="h-[17px] w-[17px]" strokeWidth={active ? 2.4 : 1.9} />
                        {it.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Tombol mobile */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print fixed left-4 top-3 z-50 grid h-10 w-10 place-items-center rounded-xl bg-[#16213a] text-white shadow-lg lg:hidden"
        aria-label="Buka menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Sidebar desktop */}
      <aside className="no-print sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col bg-[#16213a] text-[#fbf8f1] lg:flex">
        <BrandHeader />
        {nav}
        <UserFooter user={user} />
      </aside>

      {/* Drawer mobile */}
      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-[272px] flex-col bg-[#16213a] text-[#fbf8f1] shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-lg bg-white/10"
              aria-label="Tutup menu"
            >
              <X className="h-4 w-4" />
            </button>
            <BrandHeader />
            {nav}
            <UserFooter user={user} />
          </aside>
        </div>
      )}
    </>
  );
}

function BrandHeader() {
  return (
    <div className="px-5 pb-4 pt-5">
      <Link href="/dashboard" className="flex items-center gap-3">
        <span className="relative grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#e3a72f] to-[#c66b4f] shadow-lg shadow-black/30">
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#16213a]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20V9" />
            <path d="M12 9c0-3 2-6 6-6 0 4-2 6-6 6Z" />
            <path d="M12 13c0-2.5-2-5-5.5-5 0 3.3 2 5 5.5 5Z" />
          </svg>
        </span>
        <span>
          <span className="block text-[17px] font-extrabold leading-tight tracking-tight">Adm Bestari</span>
          <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#e1c577]">Administrasi &amp; Keuangan</span>
        </span>
      </Link>
    </div>
  );
}

function UserFooter({ user }: { user: { name: string; role: string } }) {
  return (
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white/12 text-sm font-bold text-[#e1c577]">
          {(user.name || "A").slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-bold">{user.name}</p>
          <p className="text-[11px] text-[#8d97ab]">{user.role === "super_admin" ? "Super Admin" : user.role === "admin" ? "Admin" : "Staf"}</p>
        </div>
      </div>
    </div>
  );
}
