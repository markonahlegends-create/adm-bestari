"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, Save, ShieldCheck, Shield, User as UserIcon } from "lucide-react";
import { saveUser, deleteUser } from "@/app/actions/admin";

interface URow { id: number; username: string; name: string; email: string; role: string; active: number; created_at: string }

const ROLES = [
  { value: "super_admin", label: "Super Admin", desc: "Akses penuh: profil perusahaan, brand, pengguna, tutup buku, backup.", cls: "badge-brand" },
  { value: "admin", label: "Admin", desc: "Mengelola transaksi, dokumen, kontak, produk, iklan.", cls: "badge-sky" },
  { value: "staff", label: "Staf", desc: "Membuat dan melihat dokumen operasional.", cls: "badge-muted" },
];

export default function UserManager({ users, currentUserId }: { users: URow[]; currentUserId: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [modal, setModal] = useState<(Partial<URow> & { password?: string }) | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    setError("");
    startTransition(async () => {
      try {
        await unwrap(saveUser({ id: modal.id, username: modal.username || "", name: modal.name || "", email: modal.email || "", role: modal.role || "staff", password: modal.password, active: modal.active !== 0 }));
        setModal(null);
        router.refresh();
      } catch (e2) { setError(e2 instanceof Error ? e2.message : "Gagal menyimpan pengguna."); }
    });
  };

  const remove = (u: URow) => {
    if (!window.confirm(`Hapus pengguna ${u.username}?`)) return;
    setError("");
    startTransition(async () => { try { await unwrap(deleteUser(u.id)); router.refresh(); } catch (e2) { setError(e2 instanceof Error ? e2.message : "Gagal menghapus pengguna."); } });
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#1f2a44]/8 px-4 py-3">
        <div>
          <h3 className="text-sm font-extrabold text-[#1f2a44]">Daftar Pengguna</h3>
          <p className="text-[11px] text-[#5b6478]">{users.length} akun · {users.filter((u) => u.role === "super_admin").length} super admin</p>
        </div>
        <button type="button" onClick={() => setModal({ role: "staff", active: 1 })} className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Tambah Pengguna</button>
      </div>
      {error && <div className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</div>}

      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>Pengguna</th><th>Username</th><th>Email</th><th>Peran</th><th>Status</th><th>Dibuat</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    <span className={`grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold text-white ${u.role === "super_admin" ? "bg-[#a63d28]" : u.role === "admin" ? "bg-[#2f6690]" : "bg-[#5b6478]"}`}>{u.name.slice(0, 1).toUpperCase()}</span>
                    <span className="font-bold text-[#1f2a44]">{u.name} {u.id === currentUserId && <span className="ml-1 rounded bg-[#e3a72f]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#7d5c22]">Anda</span>}</span>
                  </div>
                </td>
                <td className="font-mono text-xs">{u.username}</td>
                <td className="text-xs text-[#5b6478]">{u.email || "—"}</td>
                <td>
                  <span className={`badge ${ROLES.find((r) => r.value === u.role)?.cls ?? "badge-muted"}`}>
                    {u.role === "super_admin" ? <ShieldCheck className="h-3 w-3" /> : u.role === "admin" ? <Shield className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />} {ROLES.find((r) => r.value === u.role)?.label ?? u.role}
                  </span>
                </td>
                <td><span className={`badge ${u.active ? "badge-green" : "badge-rose"}`}>{u.active ? "Aktif" : "Nonaktif"}</span></td>
                <td className="whitespace-nowrap text-xs text-[#5f6a7d]">{u.created_at?.slice(0, 10) || "—"}</td>
                <td>
                  <div className="flex justify-end gap-0.5">
                    <button type="button" onClick={() => setModal({ ...u, password: "" })} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" /></button>
                    {u.id !== currentUserId && <button type="button" onClick={() => remove(u)} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setModal(null)}>
          <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1f2a44]">{modal.id ? "Ubah Pengguna" : "Tambah Pengguna"}</h3>
              <button type="button" onClick={() => setModal(null)} className="text-[#5f6a7d] hover:text-[#1f2a44]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2"><label className="label">Nama lengkap</label><input className="input" value={modal.name || ""} onChange={(e) => setModal({ ...modal, name: e.target.value })} required /></div>
              <div><label className="label">Username</label><input className="input" value={modal.username || ""} onChange={(e) => setModal({ ...modal, username: e.target.value })} required /></div>
              <div><label className="label">Email</label><input type="email" className="input" value={modal.email || ""} onChange={(e) => setModal({ ...modal, email: e.target.value })} /></div>
              <div className="col-span-2">
                <label className="label">Peran</label>
                <div className="space-y-1.5">
                  {ROLES.map((r) => (
                    <label key={r.value} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-xs transition ${modal.role === r.value ? "border-[#a63d28] bg-[#faf0eb]" : "border-[#1f2a44]/10 bg-white"}`}>
                      <input type="radio" name="role" checked={modal.role === r.value} onChange={() => setModal({ ...modal, role: r.value })} className="mt-0.5" />
                      <span><b className="text-[#1f2a44]">{r.label}</b><span className="block text-[11px] text-[#5b6478]">{r.desc}</span></span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="col-span-2"><label className="label">Kata sandi {modal.id ? "(kosongkan bila tidak diubah)" : ""}</label><input type="password" className="input" value={modal.password || ""} onChange={(e) => setModal({ ...modal, password: e.target.value })} minLength={modal.id ? undefined : 4} /></div>
              <label className="col-span-2 flex items-center gap-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={modal.active !== 0} onChange={(e) => setModal({ ...modal, active: e.target.checked ? 1 : 0 })} /> Akun aktif</label>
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
