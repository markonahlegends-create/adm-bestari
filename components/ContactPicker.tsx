"use client";

import { useEffect, useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import { Plus, UserPlus, X, Save, Building2, User } from "lucide-react";
import type { Contact } from "@/lib/types";
import { createContactQuick } from "@/app/actions/admin";

type ContactType = "customer" | "vendor" | "both";

const TYPE_LABEL: Record<ContactType, string> = {
  customer: "Pelanggan / Mitra Iklan",
  vendor: "Vendor / Pemasok",
  both: "Pelanggan & Vendor",
};

/**
 * Pemilih kontak (Kepada / Ditujukan kepada / Mitra) dengan opsi
 * "➕ Tambah pelanggan/vendor/mitra baru" langsung dari dalam form dokumen.
 * Setelah kontak dibuat, kontak otomatis terpilih pada dokumen.
 */
export default function ContactPicker({
  contacts,
  value,
  onChange,
  defaultType = "customer",
  noneLabel = "— Umum / tanpa kontak —",
  label,
  hint,
  compact = false,
}: {
  contacts: Contact[];
  value: number | null;
  onChange: (id: number | null) => void;
  defaultType?: ContactType;
  noneLabel?: string;
  label?: string;
  hint?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [list, setList] = useState<Contact[]>(contacts);
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    company_name: "",
    type: defaultType as ContactType,
    phone: "",
    email: "",
    city: "",
    address: "",
  });

  // Sinkronkan daftar bila data server berubah (mis. setelah router.refresh)
  useEffect(() => {
    setList((prev) => {
      const map = new Map<number, Contact>();
      for (const c of prev) map.set(c.id, c);
      for (const c of contacts) map.set(c.id, c);
      return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "id"));
    });
  }, [contacts]);

  const openModal = () => {
    setError("");
    setForm({ name: "", company_name: "", type: value ? (list.find((c) => c.id === value)?.type as ContactType) || defaultType : defaultType, phone: "", email: "", city: "", address: "" });
    setOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError("Nama kontak wajib diisi."); return; }
    setError("");
    setSaving(true);
    startTransition(async () => {
      try {
        const out = await unwrap(createContactQuick({ ...form }));
        const created = (out.contact as unknown as Contact) || ({ id: out.id, code: out.code, name: form.name, type: form.type, company_name: form.company_name, email: form.email, phone: form.phone, address: form.address, city: form.city, npwp: "", notes: "" } as Contact);
        setList((prev) => [...prev.filter((c) => c.id !== created.id), created].sort((a, b) => a.name.localeCompare(b.name, "id")));
        onChange(created.id);
        setOpen(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menambah kontak.");
      } finally {
        setSaving(false);
      }
    });
  };

  return (
    <div>
      {label && (
        <div className="mb-1 flex items-center justify-between gap-2">
          <label className="label !mb-0">{label}</label>
          <button type="button" onClick={openModal} className="inline-flex items-center gap-1 text-[11px] font-bold text-[#a63d28] hover:underline" title="Buat kontak baru lalu langsung dipilih di dokumen ini">
            <Plus className="h-3 w-3" /> Tambah pelanggan/vendor/mitra baru
          </button>
        </div>
      )}
      <div className="flex items-center gap-1.5">
        <select
          className={`select ${compact ? "!py-1.5 text-xs" : ""}`}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">{noneLabel}</option>
          {list.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.company_name && c.company_name !== c.name ? ` — ${c.company_name}` : ""}{c.code ? ` (${c.code})` : ""}
            </option>
          ))}
        </select>
        {!label && (
          <button type="button" onClick={openModal} className="btn btn-outline btn-sm shrink-0" title="Tambah pelanggan/vendor/mitra baru">
            <UserPlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Baru</span>
          </button>
        )}
      </div>
      {hint && <p className="mt-1 text-[11px] text-[#8d97ab]">{hint}</p>}

      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={() => setOpen(false)}>
          <form onSubmit={submit} className="my-8 w-full max-w-lg rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#1f2a44]">Tambah Pelanggan / Vendor / Mitra Baru</h3>
                <p className="mt-0.5 text-xs text-[#6b7488]">Kontak baru langsung terpilih pada dokumen ini setelah disimpan.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="text-[#8d97ab] hover:text-[#1f2a44]"><X className="h-4 w-4" /></button>
            </div>
            {error && <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</div>}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(["customer", "vendor", "both"] as ContactType[]).map((t) => (
                <button key={t} type="button" onClick={() => setForm({ ...form, type: t })} className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-[11px] font-bold transition ${form.type === t ? "border-[#a63d28] bg-[#faf0eb] text-[#a63d28]" : "border-[#1f2a44]/10 bg-white text-[#5b6478] hover:border-[#1f2a44]/25"}`}>
                  {t === "vendor" ? <Building2 className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />} {t === "vendor" ? "Vendor" : t === "both" ? "Keduanya" : "Pelanggan"}
                </button>
              ))}
            </div>
            <div className="mt-1 text-[11px] text-[#8d97ab]">Tipe: {TYPE_LABEL[form.type]}</div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Nama kontak / penanggung jawab <span className="text-rose-500">*</span></label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="mis. Budi Santoso / PT Maju Jaya" required autoFocus />
              </div>
              <div className="col-span-2">
                <label className="label">Nama perusahaan / instansi</label>
                <input className="input" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="Opsional" />
              </div>
              <div>
                <label className="label">Telepon / WhatsApp</label>
                <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+62 …" />
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@instansi.id" />
              </div>
              <div>
                <label className="label">Kota</label>
                <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Cilegon" />
              </div>
              <div>
                <label className="label">Alamat singkat</label>
                <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Opsional" />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">Batal</button>
              <button type="submit" className="btn btn-brand" disabled={pending || saving}>
                <Save className="h-4 w-4" /> {pending || saving ? "Menyimpan…" : "Simpan & pilih kontak"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
