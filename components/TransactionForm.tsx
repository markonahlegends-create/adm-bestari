"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Save, TrendingUp, TrendingDown } from "lucide-react";
import type { Account, Contact, TransactionRow } from "@/lib/types";
import { formatRp } from "@/lib/format";
import { saveTransaction } from "@/app/actions/finance";
import ContactPicker from "@/components/ContactPicker";

export default function TransactionForm({
  trx,
  accounts,
  contacts,
  isNew,
}: {
  trx: Partial<TransactionRow>;
  accounts: Account[];
  contacts: Contact[];
  isNew?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [kind, setKind] = useState<"income" | "expense">((trx.kind as "income" | "expense") || "expense");
  const [form, setForm] = useState({
    trx_date: trx.trx_date || new Date().toISOString().slice(0, 10),
    brand: trx.brand || "",
    contact_id: trx.contact_id ?? ("" as number | ""),
    category: trx.category || (kind === "expense" ? "61300" : "41900"),
    account_code: trx.account_code || "11020",
    amount: trx.amount || 0,
    payment_method: trx.payment_method || "Transfer Bank",
    reference: trx.reference || "",
    description: trx.description || "",
  });

  const cashAccounts = accounts.filter((a) => a.is_cash);
  const cats = accounts.filter((a) => (kind === "expense" ? a.type === "beban" : a.type === "pendapatan"));

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      try {
        await unwrap(saveTransaction({
          id: trx.id,
          kind,
          trx_date: form.trx_date,
          brand: form.brand,
          contact_id: form.contact_id === "" ? null : Number(form.contact_id),
          category: form.category,
          account_code: form.account_code,
          amount: Number(form.amount) || 0,
          payment_method: form.payment_method,
          reference: form.reference,
          description: form.description,
        }));
        router.push("/keuangan/transaksi");
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : "Gagal menyimpan transaksi.");
      }
    });
  };

  return (
    <>
      <div className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-[#1f2a44]/10 bg-[#fbf7f0]/95 px-4 py-3 backdrop-blur lg:px-7">
        <Link href="/keuangan/transaksi" className="btn btn-ghost btn-sm"><ChevronLeft className="h-4 w-4" /> Transaksi</Link>
        <p className="flex-1 truncate text-sm font-extrabold text-[#1f2a44]">{isNew ? "Catat Transaksi Baru" : `Ubah ${trx.trx_no ?? "Transaksi"}`}</p>
      </div>
      <main className="mx-auto w-full max-w-3xl flex-1 p-4 lg:p-7">
        <form onSubmit={submit} className="card p-5 lg:p-6">
          {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{error}</div>}

          <div className="mb-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setKind("expense"); set({ category: "61300" }); }} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-bold transition ${kind === "expense" ? "border-rose-500 bg-rose-50 text-rose-700" : "border-[#1f2a44]/10 text-[#5b6478] hover:border-[#1f2a44]/25"}`}>
              <TrendingDown className="h-4 w-4" /> Pengeluaran / Beban
            </button>
            <button type="button" onClick={() => { setKind("income"); set({ category: "41900" }); }} className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-bold transition ${kind === "income" ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-[#1f2a44]/10 text-[#5b6478] hover:border-[#1f2a44]/25"}`}>
              <TrendingUp className="h-4 w-4" /> Pendapatan Lain
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Tanggal</label>
              <input type="date" className="input" value={form.trx_date} onChange={(e) => set({ trx_date: e.target.value })} required />
            </div>
            <div>
              <label className="label">Jumlah (Rp)</label>
              <input type="number" className="input" value={form.amount} onChange={(e) => set({ amount: Number(e.target.value) })} min={1} required />
              {form.amount > 0 && <p className="mt-1 text-[11px] italic text-[#6b7488]">{formatRp(form.amount)}</p>}
            </div>
            <div>
              <label className="label">{kind === "expense" ? "Akun beban" : "Akun pendapatan"}</label>
              <select className="select" value={form.category} onChange={(e) => set({ category: e.target.value })}>
                {cats.map((a) => (<option key={a.code} value={a.code}>{a.code} · {a.name}</option>))}
              </select>
            </div>
            <div>
              <label className="label">Dibayar dari / masuk ke akun</label>
              <select className="select" value={form.account_code} onChange={(e) => set({ account_code: e.target.value })}>
                {cashAccounts.map((a) => (<option key={a.code} value={a.code}>{a.code} · {a.name}</option>))}
              </select>
            </div>
            <div>
              <label className="label">Brand</label>
              <select className="select" value={form.brand} onChange={(e) => set({ brand: e.target.value })}>
                <option value="">Umum / bersama</option>
                <option value="bestari-kids">Bestari Kids</option>
                <option value="swara-bestari">Swara Bestari</option>
              </select>
            </div>
            <div>
              <ContactPicker
                label="Kontak (opsional)"
                hint="Kontak baru bisa dibuat langsung di sini tanpa meninggalkan form transaksi."
                contacts={contacts}
                value={form.contact_id === "" ? null : Number(form.contact_id)}
                onChange={(id) => set({ contact_id: id ?? "" })}
                defaultType={kind === "income" ? "customer" : "vendor"}
                noneLabel="— Tanpa kontak —"
              />
            </div>
            <div>
              <label className="label">Metode pembayaran</label>
              <select className="select" value={form.payment_method} onChange={(e) => set({ payment_method: e.target.value })}>
                {["Transfer Bank", "Tunai", "QRIS", "Cek / Giro", "E-Wallet"].map((m) => (<option key={m}>{m}</option>))}
              </select>
            </div>
            <div>
              <label className="label">Referensi</label>
              <input className="input" value={form.reference} onChange={(e) => set({ reference: e.target.value })} placeholder="No. kwitansi / bukti" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Deskripsi</label>
              <textarea className="textarea" rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="mis. Pembayaran sewa kantor bulan Desember" required />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Link href="/keuangan/transaksi" className="btn btn-ghost">Batal</Link>
            <button type="submit" className="btn btn-brand" disabled={pending}><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan transaksi"}</button>
          </div>
        </form>
      </main>
    </>
  );
}
