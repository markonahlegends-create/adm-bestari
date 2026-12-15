"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, Save, Package, Wrench } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatRp, formatNumber } from "@/lib/format";
import { saveProduct, deleteProduct } from "@/app/actions/admin";

export default function ProductManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [modal, setModal] = useState<Partial<Product> | null>(null);
  const [filter, setFilter] = useState<"all" | "jasa" | "produk">("all");

  const rows = products.filter((p) => filter === "all" || p.category === filter);
  const lowStock = products.filter((p) => p.category === "produk" && p.stock <= p.min_stock);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    setError("");
    startTransition(async () => {
      try {
        await unwrap(saveProduct({
          id: modal.id, sku: modal.sku || "", name: modal.name || "", category: modal.category || "jasa", unit: modal.unit || "paket",
          price: Number(modal.price) || 0, cost: Number(modal.cost) || 0, stock: Number(modal.stock) || 0, min_stock: Number(modal.min_stock) || 0,
          taxable: Boolean(modal.taxable), description: modal.description || "", active: modal.active === 0 ? false : true,
        }));
        setModal(null);
        router.refresh();
      } catch (e2) { setError(e2 instanceof Error ? e2.message : "Gagal menyimpan produk."); }
    });
  };

  const remove = (id: number) => {
    if (!window.confirm("Hapus produk/layanan ini?")) return;
    setError("");
    startTransition(async () => { try { await unwrap(deleteProduct(id)); router.refresh(); } catch (e2) { setError(e2 instanceof Error ? e2.message : "Gagal menghapus."); } });
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1f2a44]/8 px-4 py-3">
        <div className="flex rounded-lg bg-[#1f2a44]/8 p-0.5">
          {([["all", "Semua"], ["jasa", "Jasa & Paket"], ["produk", "Produk Fisik"]] as const).map(([v, l]) => (
            <button key={v} type="button" onClick={() => setFilter(v)} className={`rounded-md px-3 py-1.5 text-xs font-bold ${filter === v ? "bg-white text-[#1f2a44] shadow-sm" : "text-[#5b6478]"}`}>{l}</button>
          ))}
        </div>
        <span className="text-xs text-[#6b7488]">{rows.length} item</span>
        {lowStock.length > 0 && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">⚠ {lowStock.length} stok menipis</span>}
        <button type="button" onClick={() => setModal({ category: "jasa", unit: "paket", taxable: 1, active: 1 })} className="btn btn-brand btn-sm ml-auto"><Plus className="h-4 w-4" /> Tambah Produk / Layanan</button>
      </div>
      {error && <div className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</div>}
      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>SKU</th><th>Nama</th><th>Kategori</th><th>Satuan</th><th className="num">Harga Jual</th><th className="num">Harga Pokok</th><th className="num">Stok</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="font-mono text-[11px] font-bold text-[#a63d28]">{p.sku}</td>
                <td className="max-w-[260px]">
                  <p className="truncate font-bold text-[#1f2a44]">{p.name}</p>
                  <p className="truncate text-[11px] text-[#8d97ab]">{p.description}</p>
                </td>
                <td><span className={`badge ${p.category === "jasa" ? "badge-sky" : "badge-gold"}`}>{p.category === "jasa" ? <Wrench className="h-3 w-3" /> : <Package className="h-3 w-3" />} {p.category === "jasa" ? "Jasa" : "Produk"}</span></td>
                <td className="text-xs">{p.unit}</td>
                <td className="num font-semibold">{formatRp(p.price)}</td>
                <td className="num text-xs text-[#5b6478]">{p.category === "produk" ? formatRp(p.cost) : "—"}</td>
                <td className={`num text-xs font-bold ${p.category === "produk" && p.stock <= p.min_stock ? "text-rose-600" : ""}`}>{p.category === "produk" ? formatNumber(p.stock) : "—"}</td>
                <td><span className={`badge ${p.active ? "badge-green" : "badge-muted"}`}>{p.active ? "Aktif" : "Nonaktif"}</span></td>
                <td>
                  <div className="flex justify-end gap-0.5">
                    <button type="button" onClick={() => setModal(p)} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => remove(p.id)} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={() => setModal(null)}>
          <form onSubmit={submit} className="my-8 w-full max-w-xl rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1f2a44]">{modal.id ? "Ubah Produk / Layanan" : "Tambah Produk / Layanan"}</h3>
              <button type="button" onClick={() => setModal(null)} className="text-[#8d97ab] hover:text-[#1f2a44]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div><label className="label">SKU / kode</label><input className="input" value={modal.sku || ""} onChange={(e) => setModal({ ...modal, sku: e.target.value })} placeholder="mis. IKL-SB-01" /></div>
              <div><label className="label">Kategori</label><select className="select" value={modal.category || "jasa"} onChange={(e) => setModal({ ...modal, category: e.target.value as Product["category"] })}><option value="jasa">Jasa & Paket</option><option value="produk">Produk Fisik</option></select></div>
              <div className="col-span-2"><label className="label">Nama</label><input className="input" value={modal.name || ""} onChange={(e) => setModal({ ...modal, name: e.target.value })} required /></div>
              <div><label className="label">Satuan</label><input className="input" value={modal.unit || "paket"} onChange={(e) => setModal({ ...modal, unit: e.target.value })} placeholder="paket / bulan / eksemplar" /></div>
              <div><label className="label">Harga jual (Rp)</label><input type="number" className="input" value={modal.price ?? 0} onChange={(e) => setModal({ ...modal, price: Number(e.target.value) })} /></div>
              <div><label className="label">Harga pokok (Rp)</label><input type="number" className="input" value={modal.cost ?? 0} onChange={(e) => setModal({ ...modal, cost: Number(e.target.value) })} /></div>
              <div><label className="label">Stok</label><input type="number" className="input" value={modal.stock ?? 0} onChange={(e) => setModal({ ...modal, stock: Number(e.target.value) })} /></div>
              <div><label className="label">Stok minimum</label><input type="number" className="input" value={modal.min_stock ?? 0} onChange={(e) => setModal({ ...modal, min_stock: Number(e.target.value) })} /></div>
              <div className="flex items-end"><label className="flex items-center gap-2 pb-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={Boolean(modal.taxable)} onChange={(e) => setModal({ ...modal, taxable: e.target.checked ? 1 : 0 })} /> Kena PPN</label></div>
              <div className="col-span-2"><label className="label">Deskripsi</label><textarea className="textarea" rows={2} value={modal.description || ""} onChange={(e) => setModal({ ...modal, description: e.target.value })} /></div>
              <label className="col-span-2 flex items-center gap-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={modal.active !== 0} onChange={(e) => setModal({ ...modal, active: e.target.checked ? 1 : 0 })} /> Aktif</label>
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
