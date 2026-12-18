"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X, Save, ChevronDown, ChevronRight } from "lucide-react";
import { saveManualJournal, deleteManualJournal } from "@/app/actions/finance";
import { formatRp, formatDateShort } from "@/lib/format";
import type { Account } from "@/lib/types";

interface JLine { id: number; account_code: string; debit: number; credit: number; memo: string; account_name: string }
interface Journal { id: number; je_no: string; je_date: string; memo: string; ref: string; source: string; status: string; lines: JLine[] }

const SOURCE_LABEL: Record<string, string> = {
  invoice: "Invoice", payment: "Pembayaran", transaction: "Transaksi kas", bill: "Pembelian", manual: "Manual", cogs: "HPP", depreciation: "Penyusutan", asset: "Aset", closing: "Tutup buku",
};

export default function JournalManager({ journals, accounts, from, to, sources }: { journals: Journal[]; accounts: Account[]; from: string; to: string; sources: { source: string; c: number }[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState<number | null>(journals[0]?.id ?? null);
  const [modal, setModal] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    je_date: new Date().toISOString().slice(0, 10),
    memo: "",
    ref: "",
    lines: [
      { account_code: "", debit: 0, credit: 0, memo: "" },
      { account_code: "", debit: 0, credit: 0, memo: "" },
    ],
  });

  const setFilter = (k: string, v: string) => {
    const sp = new URLSearchParams({ from, to });
    if (k !== "source" && v) sp.set(k, v);
    if (k === "source" && v && v !== "all") sp.set("source", v);
    if (k === "source") {
      const cur = new URLSearchParams(window.location.search);
      if (!v || v === "all") cur.delete("source"); else cur.set("source", v);
      router.push(`/keuangan/jurnal?${cur.toString()}`);
      return;
    }
    router.push(`/keuangan/jurnal?${sp.toString()}`);
  };

  const setLine = (i: number, patch: Partial<JLine>) => setForm((f) => ({ ...f, lines: f.lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) }));
  const addLine = () => setForm((f) => ({ ...f, lines: [...f.lines, { account_code: "", debit: 0, credit: 0, memo: "" }] }));
  const removeLine = (i: number) => setForm((f) => ({ ...f, lines: f.lines.filter((_, idx) => idx !== i) }));

  const d = form.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const c = form.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.memo.trim()) return setError("Memo jurnal wajib diisi.");
    startTransition(async () => {
      try {
        await unwrap(saveManualJournal(form));
        setModal(false);
        setForm({ je_date: new Date().toISOString().slice(0, 10), memo: "", ref: "", lines: [{ account_code: "", debit: 0, credit: 0, memo: "" }, { account_code: "", debit: 0, credit: 0, memo: "" }] });
        router.refresh();
      } catch (e2) {
        setError(e2 instanceof Error ? e2.message : "Gagal menyimpan jurnal.");
      }
    });
  };

  const remove = (id: number) => {
    if (!window.confirm("Hapus jurnal manual ini?")) return;
    startTransition(async () => {
      try { await unwrap(deleteManualJournal(id)); router.refresh(); } catch (e2) { setError(e2 instanceof Error ? e2.message : "Gagal menghapus."); }
    });
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#1f2a44]/8 px-4 py-3">
        <input type="date" className="input !w-auto !py-2" value={from} onChange={(e) => setFilter("from", e.target.value)} aria-label="Dari tanggal" />
        <span className="text-xs text-[#5f6a7d]">s.d.</span>
        <input type="date" className="input !w-auto !py-2" value={to} onChange={(e) => setFilter("to", e.target.value)} aria-label="Sampai tanggal" />
        <select className="select !w-auto !py-2" onChange={(e) => setFilter("source", e.target.value)} defaultValue="">
          <option value="">Semua sumber</option>
          {sources.map((s) => (<option key={s.source} value={s.source}>{SOURCE_LABEL[s.source] ?? s.source} ({s.c})</option>))}
        </select>
        <button type="button" onClick={() => setModal(true)} className="btn btn-brand btn-sm ml-auto"><Plus className="h-4 w-4" /> Jurnal Manual</button>
      </div>
      {error && <div className="mx-4 mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</div>}

      <div className="divide-y divide-[#1f2a44]/6">
        {journals.map((j) => (
          <div key={j.id}>
            <button type="button" onClick={() => setOpen(open === j.id ? null : j.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#faf7f0]">
              {open === j.id ? <ChevronDown className="h-4 w-4 text-[#5f6a7d]" /> : <ChevronRight className="h-4 w-4 text-[#5f6a7d]" />}
              <span className="w-[86px] shrink-0 text-xs font-bold text-[#1f2a44]">{formatDateShort(j.je_date)}</span>
              <span className="hidden w-[86px] shrink-0 font-mono text-[11px] font-bold text-[#a63d28] sm:block">{j.je_no}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#1f2a44]">{j.memo}</span>
              <span className="hidden rounded-full bg-[#1f2a44]/8 px-2 py-0.5 text-[10px] font-bold text-[#5b6478] md:inline">{SOURCE_LABEL[j.source] ?? j.source}</span>
              <span className="w-[110px] shrink-0 text-right text-sm font-bold tabular-nums text-[#1f2a44]">{formatRp(j.lines.reduce((s, l) => s + Number(l.debit), 0))}</span>
              {j.source === "manual" && (
                <span onClick={(e) => { e.stopPropagation(); remove(j.id); }} className="grid h-7 w-7 place-items-center rounded-md text-rose-500 hover:bg-rose-50" title="Hapus jurnal manual">
                  <Trash2 className="h-3.5 w-3.5" />
                </span>
              )}
            </button>
            {open === j.id && (
              <div className="bg-[#faf7f0] px-4 pb-3 pt-1">
                <div className="table-wrap">
                  <table className="tbl">
                    <thead>
                      <tr><th>Kode</th><th>Nama Akun</th><th>Memo</th><th className="num">Debit</th><th className="num">Kredit</th></tr>
                    </thead>
                    <tbody>
                      {j.lines.map((l) => (
                        <tr key={l.id}>
                          <td className="font-mono text-[11px] font-bold text-[#a63d28]">{l.account_code}</td>
                          <td className="text-xs font-semibold">{l.account_name}</td>
                          <td className="text-xs text-[#5b6478]">{l.memo || "—"}</td>
                          <td className="num">{Number(l.debit) > 0 ? formatRp(l.debit) : "—"}</td>
                          <td className="num">{Number(l.credit) > 0 ? formatRp(l.credit) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={3}>Total {j.ref ? <span className="font-normal text-[#5b6478]">· Ref {j.ref}</span> : null}</td>
                        <td className="num">{formatRp(j.lines.reduce((s, l) => s + Number(l.debit), 0))}</td>
                        <td className="num">{formatRp(j.lines.reduce((s, l) => s + Number(l.credit), 0))}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={() => setModal(false)}>
          <form onSubmit={submit} className="my-8 w-full max-w-2xl rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#1f2a44]">Jurnal Umum Manual</h3>
              <button type="button" onClick={() => setModal(false)} className="text-[#5f6a7d] hover:text-[#1f2a44]"><X className="h-4 w-4" /></button>
            </div>
            <p className="mt-0.5 text-xs text-[#5b6478]">Untuk penyesuaian (accrual, koreksi, reklasifikasi). Total debit harus sama dengan total kredit.</p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div>
                <label className="label">Tanggal</label>
                <input type="date" className="input" value={form.je_date} onChange={(e) => setForm({ ...form, je_date: e.target.value })} required />
              </div>
              <div className="col-span-2">
                <label className="label">Memo / keterangan</label>
                <input className="input" value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} placeholder="mis. Penyesuaian sewa dibayar di muka" required />
              </div>
            </div>
            <div className="mt-3">
              <label className="label">Referensi (opsional)</label>
              <input className="input" value={form.ref} onChange={(e) => setForm({ ...form, ref: e.target.value })} placeholder="No. bukti / dokumen" />
            </div>

            <div className="mt-4 space-y-2">
              {form.lines.map((l, i) => (
                <div key={i} className="grid grid-cols-[1fr_110px_110px_1fr_32px] items-center gap-2">
                  <select className="select !py-1.5 text-xs" value={l.account_code} onChange={(e) => setLine(i, { account_code: e.target.value })} required>
                    <option value="">Pilih akun…</option>
                    {accounts.map((a) => (<option key={a.code} value={a.code}>{a.code} · {a.name}</option>))}
                  </select>
                  <input type="number" className="input !px-2 !py-1.5 text-xs" placeholder="Debit" value={l.debit || ""} onChange={(e) => setLine(i, { debit: Number(e.target.value), credit: 0 })} />
                  <input type="number" className="input !px-2 !py-1.5 text-xs" placeholder="Kredit" value={l.credit || ""} onChange={(e) => setLine(i, { credit: Number(e.target.value), debit: 0 })} />
                  <input className="input !px-2 !py-1.5 text-xs" placeholder="Memo baris" value={l.memo} onChange={(e) => setLine(i, { memo: e.target.value })} />
                  <button type="button" onClick={() => removeLine(i)} className="grid h-7 w-7 place-items-center rounded-md text-rose-500 hover:bg-rose-50" disabled={form.lines.length <= 2}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
              <button type="button" onClick={addLine} className="btn btn-outline btn-sm"><Plus className="h-3.5 w-3.5" /> Tambah baris</button>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-[#faf7f0] px-4 py-2.5 text-sm">
              <span className="font-semibold text-[#5b6478]">Total Debit <b className="text-[#1f2a44]">{formatRp(d)}</b> · Total Kredit <b className={Math.abs(d - c) > 0.5 ? "text-rose-600" : "text-emerald-700"}>{formatRp(c)}</b></span>
              {Math.abs(d - c) > 0.5 ? <span className="text-xs font-bold text-rose-600">Selisih {formatRp(Math.abs(d - c))}</span> : <span className="text-xs font-bold text-emerald-700">Seimbang ✓</span>}
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setModal(false)} className="btn btn-ghost">Batal</button>
              <button type="submit" className="btn btn-brand" disabled={pending || Math.abs(d - c) > 0.5}><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Posting jurnal"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
