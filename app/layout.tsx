import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Adm Bestari — Administrasi & Keuangan",
    template: "%s · Adm Bestari",
  },
  description:
    "Aplikasi administrasi dan keuangan untuk Bestari Kids dan Swara Bestari: pencatatan keuangan, laporan, surat-menyurat, proposal penawaran, invoice, kuitansi, nota, dan surat jalan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
