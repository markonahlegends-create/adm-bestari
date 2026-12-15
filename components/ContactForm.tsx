"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Save, Trash2, Building2, User } from "lucide-react";
import type { Contact } from "@/lib/types";
import { saveContact, deleteContact } from "@/app/actions/admin";

export default function ContactForm({ contact, isNew }: { contact: Partial<Contact>; isNew?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: contact.name || "",
    type: (contact.type || "customer") as "customer" | "vendor" | "both",
    company_name: contact.company_name || "",
    email: contact.email || "",
    phone: contact.phone || "",
    address: contact.address || "",
    city: contact.city || "",
    npwp: contact.npwp || "",
    notes: contact.notes || "",
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) { setError("Nama kontak wajib diisi."); return; }
    startTransition(async () => {
      try {
        await unwrap(saveContact({ id: contact.id, ...form }));
        router.push("/kontak");
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : "Gagal menyimpan kontak.");
      }
    });
  };

  const remove = () => {
    if (!contact.id) return;
    if (!window.confirm(`Hapus kontak ${contact.name}?`)) return;
    startTransition(async () => {
      try { await unwrap(deleteContact(contact.id!)); router.push("/kontak"); } catch (e2) { setError(e2 instanceof Error ? e2.message : "Gagal menghapus kontak."); }
    });
  };

  return (
    <>
      <div className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-[#1f2a44]/10 bg-[#fbf7f0]/95 px-4 py-3 backdrop-blur lg:px-7">
        <Link href="/kontak" className="btn btn-ghost btn-sm"><ChevronLeft className="h-4 w-4" /> Kontak</Link>
        <p className="flex-1 truncate text-sm font-extrabold text-[#1f2a44]">{isNew ? "Tambah Kontak" : contact.name}</p>
        {!isNew && <button type="button" onClick={remove} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> Hapus</button>}
      </div>
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 lg:p-7">
        <form onSubmit={submit} className="card p-5 lg:p-6">
          {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{error}</div>}
          <div className="mb-5 grid grid-cols-3 gap-2">
            {([{ v: "customer", l: "Pelanggan / Mitra", i: User }, { v: "vendor", l: "Vendor", i: Building2 }, { v: "both", l: "Keduanya", i: Building2 }] as { v: "customer" | "vendor" | "both"; l: string; i: typeof User }[]).map(({ v, l, i: Icon }) => (
              <button key={v} type="button" onClick={() => setForm({ ...form, type: v })} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-bold transition ${form.type === v ? "border-[#a63d28] bg-[#faf0eb] text-[#a63d28]" : "border-[#1f2a44]/10 text-[#5b6478] hover:border-[#1f2a44]/25"}`}>
                <Icon className="h-4 w-4" /> {l}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Nama kontak / penanggung jawab</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label className="label">Nama perusahaan / instansi</label><input className="input" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></div>
            <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className="label">Telepon / WhatsApp</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className="label">Kota</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div><label className="label">NPWP</label><input className="input" value={form.npwp} onChange={(e) => setForm({ ...form, npwp: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label">Alamat</label><textarea className="textarea" rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label">Catatan</label><textarea className="textarea" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Link href="/kontak" className="btn btn-ghost">Batal</Link>
            <button type="submit" className="btn btn-brand" disabled={pending}><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan kontak"}</button>
          </div>
        </form>
      </main>
    </>
  );
}
