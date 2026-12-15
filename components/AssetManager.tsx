"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X, Save, CalendarClock } from "lucide-react";
import { saveAsset, deleteAsset, runDepreciation } from "@/app/actions/finance";
import { formatRp, formatDateShort } from "@/lib/format";
import type { Account } from "@/lib/types";

interface AssetRow {
  id: number; name: string; category: string; purchase_date: string; cost: number; salvage: number; life_months: number;
  account_code: string; notes: string; dep_months: number; per_month: number; accumulated: number; book_value: number; remaining_months: number;
}

export default function AssetManager({ assets, accounts }: { assets: AssetRow[]; accounts: Account[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [modal, setModal] = useState<Partial<AssetRow> | null>(null);
  const [error, setError] = useState("");
  const [months, setMonths] = useState<Record<number, number>>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    setError("");
    startTransition(async () => {
      try {
        await unwrap(saveAsset({
          id: modal.id,
          name: modal.name || "",
          category: modal.category || "Peralatan Kantor",
          purchase_date: modal.purchase_date || new Date().toISOString().slice(0, 10),
          cost: Number(modal.cost) || 0,
          salvage: Number(modal.salvage) || 0,
          life_months: Number(modal.life_months) || 48,
          account_code: modal.account_code || "12100",
          notes: modal.notes || "",
        }));
        setModal(null);
        router.refresh();
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : "Gagal menyimpan aset.");
      }
    });
  };

  const depreciate = (id: number) => {
    setError("");
    startTransition(async () => {
      try {
        await unwrap(runDepreciation(id, months[id] || 1));
        router.refresh();
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : "Gagal menjalankan penyusutan.");
      }
    });
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#1f2a44]/8 px-4 py-3">
        <h3 className="text-sm font-extrabold text-[#1f2a44]">Daftar Aset Tetap</h3>
        <button type="button" onClick={() => setModal({ category: "Peralatan Kantor", life_months: 48, account_code: "12100", purchase_date: new Date().toISOString().slice(0, 10) })} className="btn btn-brand btn-sm">
          <Plus className="h-4 w-4" /> Tambah Aset
        </button>
      </div>
      {error && <div className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</div>}

      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Nama Aset</th>
              <th>Tgl Perolehan</th>
              <th className="num">Harga Perolehan</th>
              <th className="num">Penyusutan/Bln</th>
              <th className="num">Akumulasi</th>
              <th className="num">Nilai Buku</th>
              <th className="text-center">Umur (bln)</th>
              <th className="text-center">Penyusutan</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => (
              <tr key={a.id}>
                <td>
                  <p className="font-bold text-[#1f2a44]">{a.name}</p>
                  <p className="text-[11px] text-[#8d97ab]">{a.category} · akun {a.account_code}</p>
                </td>
                <td className="whitespace-nowrap text-xs">{formatDateShort(a.purchase_date)}</td>
                <td className="num">{formatRp(a.cost)}</td>
                <td className="num text-xs">{formatRp(a.per_month)}</td>
                <td className="num text-xs text-[#5b6478]">{formatRp(a.accumulated)}</td>
                <td className="num font-bold">{formatRp(a.book_value)}</td>
                <td className="text-center text-xs">{Math.min(a.dep_months, a.life_months)} / {a.life_months}</td>
                <td>
                  <div className="flex items-center justify-center gap-1">
                    <input type="number" min={1} max={Math.max(1, a.remaining_months)} value={months[a.id] ?? 1} onChange={(e) => setMonths({ ...months, [a.id]: Number(e.target.value) })} className="input !w-14 !px-1.5 !py-1 text-center text-xs" disabled={a.remaining_months <= 0} />
                    <button type="button" onClick={() => depreciate(a.id)} disabled={pending || a.remaining_months <= 0} className="btn btn-outline btn-sm" title="Posting jurnal penyusutan">
                      <CalendarClock className="h-3.5 w-3.5" /> {a.remaining_months <= 0 ? "Penuh" : "Susutkan"}
                    </button>
                  </div>
                </td>
                <td>
                  <div className="flex justify-end gap-0.5">
                    <button type="button" onClick={() => setModal(a)} className="btn btn-ghost btn-sm">Ubah</button>
                    <button type="button" onClick={() => { if (window.confirm(`Hapus aset ${a.name}?`)) startTransition(async () => { await unwrap(deleteAsset(a.id)); router.refresh(); }); }} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setModal(null)}>
          <form onSubmit={submit} className="w-full max-w-lg rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1f2a44]">{modal.id ? "Ubah Aset" : "Tambah Aset Tetap"}</h3>
              <button type="button" onClick={() => setModal(null)} className="text-[#8d97ab] hover:text-[#1f2a44]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Nama aset</label>
                <input className="input" value={modal.name || ""} onChange={(e) => setModal({ ...modal, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">Kategori</label>
                <select className="select" value={modal.category || "Peralatan Kantor"} onChange={(e) => setModal({ ...modal, category: e.target.value })}>
                  {["Peralatan Kantor", "Peralatan Studio & Kamera", "Kendaraan Operasional", "Bangunan", "Lainnya"].map((c) => (<option key={c}>{c}</option>))}
                </select>
              </div>
              <div>
                <label className="label">Akun aset</label>
                <select className="select" value={modal.account_code || "12100"} onChange={(e) => setModal({ ...modal, account_code: e.target.value })}>
                  {accounts.map((a) => (<option key={a.code} value={a.code}>{a.code} · {a.name}</option>))}
                </select>
              </div>
              <div>
                <label className="label">Tanggal perolehan</label>
                <input type="date" className="input" value={modal.purchase_date || ""} onChange={(e) => setModal({ ...modal, purchase_date: e.target.value })} required />
              </div>
              <div>
                <label className="label">Harga perolehan</label>
                <input type="number" className="input" value={modal.cost || 0} onChange={(e) => setModal({ ...modal, cost: Number(e.target.value) })} required />
              </div>
              <div>
                <label className="label">Nilai residu / sisa</label>
                <input type="number" className="input" value={modal.salvage || 0} onChange={(e) => setModal({ ...modal, salvage: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">Umur ekonomis (bulan)</label>
                <input type="number" className="input" value={modal.life_months || 48} onChange={(e) => setModal({ ...modal, life_months: Number(e.target.value) })} />
              </div>
              <div className="col-span-2">
                <label className="label">Catatan</label>
                <textarea className="textarea" rows={2} value={modal.notes || ""} onChange={(e) => setModal({ ...modal, notes: e.target.value })} />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setModal(null)} className="btn btn-ghost">Batal</button>
              <button type="submit" className="btn btn-brand" disabled={pending}><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
