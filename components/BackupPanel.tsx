"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { Download, CalendarCheck, RefreshCw, Loader2, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { exportBackup, closeYear, markAllOverdue } from "@/app/actions/finance";

export default function BackupPanel({ isSuper }: { isSuper: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));

  const download = () => {
    setErr(""); setMsg("");
    startTransition(async () => {
      try {
        const json = await unwrap(exportBackup());
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `backup-adm-bestari-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setMsg("Backup JSON berhasil diunduh.");
      } catch (e) { setErr(e instanceof Error ? e.message : "Gagal mengekspor backup."); }
    });
  };

  const doClose = () => {
    if (!window.confirm(`Tutup tahun buku ${year}? Jurnal penutup akan memindahkan laba/rugi ke Laba Ditahan (31200).`)) return;
    setErr(""); setMsg("");
    startTransition(async () => {
      try {
        const out = await unwrap(closeYear(year));
        setMsg(`Tahun buku ${year} ditutup. Laba bersih ${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(out.net)} dipindahkan ke Laba Ditahan.`);
        router.refresh();
      } catch (e) { setErr(e instanceof Error ? e.message : "Gagal menutup tahun buku."); }
    });
  };

  const doOverdue = () => {
    setErr(""); setMsg("");
    startTransition(async () => {
      try { await unwrap(markAllOverdue()); setMsg("Status invoice yang lewat jatuh tempo berhasil diperbarui."); router.refresh(); } catch (e) { setErr(e instanceof Error ? e.message : "Gagal memperbarui status."); }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" onClick={download} disabled={!isSuper || pending} className="btn btn-brand btn-sm" title={isSuper ? "Unduh JSON" : "Hanya Super Admin"}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Unduh Backup JSON
        </button>
        <button type="button" onClick={doOverdue} disabled={pending} className="btn btn-outline btn-sm">
          <RefreshCw className="h-4 w-4" /> Perbarui status jatuh tempo
        </button>
        <span className="mx-1 h-5 w-px bg-[#1f2a44]/15" />
        <input type="number" value={year} onChange={(e) => setYear(e.target.value)} className="input !w-24 !py-1.5" aria-label="Tahun buku" />
        <button type="button" onClick={doClose} disabled={!isSuper || pending} className="btn btn-outline btn-sm" title={isSuper ? "Posting jurnal penutup" : "Hanya Super Admin"}>
          <CalendarCheck className="h-4 w-4" /> Tutup Tahun Buku
        </button>
      </div>
      {msg && <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> {msg}</p>}
      {err && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{err}</p>}
      <p className="text-[11px] leading-relaxed text-[#8d97ab]">
        File backup berisi seluruh tabel: perusahaan, brand, kontak, produk, akun, dokumen, pembayaran, transaksi, jurnal, surat, aset, media iklan, slot, paket, dan pengaturan.
        Simpan di tempat aman — file ini memuat data keuangan lengkap.
      </p>
    </div>
  );
}
