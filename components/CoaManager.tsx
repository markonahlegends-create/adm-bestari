"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { Plus, Pencil, Trash2, X, Save, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { saveAccount, deleteAccount } from "@/app/actions/finance";
import { formatRp } from "@/lib/format";

interface Row {
  id: number; code: string; name: string; type: string; normal: string; group_name: string; is_cash: number; opening_balance: number; system: number; active: number; balance: number;
}

const GROUPS: Record<string, string[]> = {
  aset: ["Aset Lancar", "Aset Tetap", "Aset Lainnya"],
  kewajiban: ["Kewajiban Jangka Pendek", "Kewajiban Jangka Panjang"],
  ekuitas: ["Ekuitas"],
  pendapatan: ["Pendapatan Usaha", "Pendapatan Lain"],
  beban: ["Harga Pokok Penjualan", "Beban Operasional", "Beban Lain-lain"],
};

export default function CoaManager({ accounts }: { accounts: Row[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [editing, setEditing] = useState<Partial<Row> | null>(null);
  const [error, setError] = useState("");

  const filtered = accounts.filter((a) => {
    const okQ = !q || a.code.includes(q) || a.name.toLowerCase().includes(q.toLowerCase()) || a.group_name.toLowerCase().includes(q.toLowerCase());
    return okQ && (!typeFilter || a.type === typeFilter);
  });
  const grouped = filtered.reduce<Record<string, Row[]>>((acc, a) => {
    const key = `${a.type}|${a.group_name}`;
    (acc[key] ??= []).push(a);
    return acc;
  }, {});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setError("");
    startTransition(async () => {
      try {
        await unwrap(saveAccount({
          id: editing.id,
          code: editing.code || "",
          name: editing.name || "",
          type: editing.type || "beban",
          normal: editing.normal || "debit",
          group_name: editing.group_name || "Beban Operasional",
          is_cash: Boolean(editing.is_cash),
        }));
        setEditing(null);
        router.refresh();
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : "Gagal menyimpan akun.");
      }
    });
  };

  const remove = (id: number) => {
    if (!window.confirm("Hapus akun ini?")) return;
    setError("");
    startTransition(async () => {
      try {
        await unwrap(deleteAccount(id));
        router.refresh();
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : "Gagal menghapus akun.");
      }
    });
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1f2a44]/8 px-4 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5f6a7d]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kode atau nama akun…" className="w-64 rounded-lg border border-[#1f2a44]/15 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#a63d28]" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="select !w-auto !py-2">
          <option value="">Semua tipe</option>
          {Object.entries({ aset: "Aset", kewajiban: "Kewajiban", ekuitas: "Ekuitas", pendapatan: "Pendapatan", beban: "Beban" }).map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
        </select>
        <span className="text-xs text-[#5b6478]">{filtered.length} akun</span>
        <button type="button" onClick={() => setEditing({ type: "beban", normal: "debit", group_name: "Beban Operasional", is_cash: 0 })} className="btn btn-brand btn-sm ml-auto">
          <Plus className="h-4 w-4" /> Tambah Akun
        </button>
      </div>

      {error && <div className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</div>}

      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama Akun</th>
              <th>Tipe</th>
              <th>Kelompok</th>
              <th>Saldo Normal</th>
              <th className="num">Saldo Berjalan</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {Object.entries(grouped).map(([key, rows]) => {
              const [type, group] = key.split("|");
              return (
                <>
                  <tr key={key} className="bg-[#f4efe4]/70">
                    <td colSpan={7} className="!py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#5b6478]">
                      {type} · {group}
                    </td>
                  </tr>
                  {rows.map((a) => (
                    <tr key={a.id}>
                      <td className="font-mono text-xs font-bold text-[#a63d28]">{a.code}</td>
                      <td className="font-semibold text-[#1f2a44]">
                        {a.name}
                        {a.is_cash ? <span className="ml-1.5 rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sky-700">kas/bank</span> : null}
                        {!a.active ? <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500">nonaktif</span> : null}
                      </td>
                      <td className="text-xs capitalize">{a.type}</td>
                      <td className="text-xs text-[#5b6478]">{a.group_name}</td>
                      <td className="text-xs capitalize">{a.normal}</td>
                      <td className={`num font-semibold ${a.balance < 0 ? "text-rose-600" : "text-[#1f2a44]"}`}>{formatRp(a.balance)}</td>
                      <td>
                        <div className="flex justify-end gap-0.5">
                          <button type="button" onClick={() => setEditing(a)} className="btn btn-ghost btn-sm" title="Ubah"><Pencil className="h-3.5 w-3.5" /></button>
                          {!a.system && (
                            <button type="button" onClick={() => remove(a.id)} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50" title="Hapus"><Trash2 className="h-3.5 w-3.5" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setEditing(null)}>
          <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1f2a44]">{editing.id ? "Ubah Akun" : "Tambah Akun Baru"}</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-[#5f6a7d] hover:text-[#1f2a44]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="label">Kode akun</label>
                <input className="input" value={editing.code || ""} onChange={(e) => setEditing({ ...editing, code: e.target.value })} placeholder="62150" required />
              </div>
              <div>
                <label className="label">Saldo normal</label>
                <select className="select" value={editing.normal || "debit"} onChange={(e) => setEditing({ ...editing, normal: e.target.value })}>
                  <option value="debit">Debit</option>
                  <option value="kredit">Kredit</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Nama akun</label>
                <input className="input" value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">Tipe</label>
                <select className="select" value={editing.type || "beban"} onChange={(e) => setEditing({ ...editing, type: e.target.value, group_name: GROUPS[e.target.value]?.[0] || "" })}>
                  {Object.entries({ aset: "Aset", kewajiban: "Kewajiban", ekuitas: "Ekuitas", pendapatan: "Pendapatan", beban: "Beban" }).map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
                </select>
              </div>
              <div>
                <label className="label">Kelompok</label>
                <select className="select" value={editing.group_name || ""} onChange={(e) => setEditing({ ...editing, group_name: e.target.value })}>
                  {(GROUPS[editing.type || "beban"] || []).map((g) => (<option key={g}>{g}</option>))}
                </select>
              </div>
              <label className="col-span-2 flex items-center gap-2 text-sm font-semibold text-[#1f2a44]">
                <input type="checkbox" checked={Boolean(editing.is_cash)} onChange={(e) => setEditing({ ...editing, is_cash: e.target.checked ? 1 : 0 })} />
                Akun kas / bank (muncul di pilihan pembayaran)
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost">Batal</button>
              <button type="submit" className="btn btn-brand" disabled={pending}><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
