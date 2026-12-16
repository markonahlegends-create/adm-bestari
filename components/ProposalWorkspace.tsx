"use client";

import { useMemo, useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Save, Printer, Plus, Trash2, ArrowRightLeft, CheckCircle2, Send, XCircle, Trash, Eye } from "lucide-react";
import type { AdSlotRow, Brand, BrandKey, Company, Contact, InvoiceItem, PackageRow } from "@/lib/types";
import { ProposalDoc } from "@/components/docs/ProposalDoc";
import ContactPicker from "@/components/ContactPicker";
import { isMomentPackage } from "@/lib/momentPackages";
import { formatRp, formatDateShort, docStatusLabel, docStatusClass } from "@/lib/format";
import { saveProposal, setProposalStatus, deleteProposal, proposalToInvoice } from "@/app/actions/letters";

interface Props {
  doc: {
    id: number;
    doc_no: string;
    brand: string;
    doc_date: string;
    status: string;
    contact_id: number | null;
    title: string;
    meta: {
      periode?: string; validity_days?: number; payment_terms?: string; catatan?: string;
      package_ids?: number[]; slot_ids?: number[]; selected_items?: InvoiceItem[];
    };
  };
  isNew?: boolean;
  brands: Record<BrandKey, Brand>;
  company: Company;
  contacts: Contact[];
  slots: AdSlotRow[];
  packages: PackageRow[];
  ledgers: Record<string, { name: string; publisher: string; frequency: string; circulation: number; readers: number; audience_note: string } | null>;
}

export default function ProposalWorkspace({ doc, isNew, brands, company, contacts, slots, packages, ledgers }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");

  const [brand, setBrand] = useState(doc.brand || "bestari-kids");
  const [docDate, setDocDate] = useState(doc.doc_date || new Date().toISOString().slice(0, 10));
  const [contactId, setContactId] = useState<number | null>(doc.contact_id);
  const [title, setTitle] = useState(doc.title || "Proposal Kerja Sama & Penempatan Iklan");
  const [periode, setPeriode] = useState(doc.meta?.periode || "");
  const [validity, setValidity] = useState(doc.meta?.validity_days ?? 14);
  const [paymentTerms, setPaymentTerms] = useState(doc.meta?.payment_terms || "50% di muka, 50% sebelum penayangan berakhir");
  const [catatan, setCatatan] = useState(doc.meta?.catatan || "");
  const [packageIds, setPackageIds] = useState<number[]>(doc.meta?.package_ids || []);
  const [slotIds, setSlotIds] = useState<number[]>(doc.meta?.slot_ids || []);
  const [items, setItems] = useState<InvoiceItem[]>(doc.meta?.selected_items || []);
  const [docId, setDocId] = useState(doc.id || 0);
  const [status, setStatus] = useState(doc.status || "draft");

  const brandObj = brands[(brand as BrandKey) in brands ? (brand as BrandKey) : "bestari-kids"];
  const brandSlots = slots.filter((s) => s.brand === brand).sort((a, b) => a.sort - b.sort);
  const brandPackages = packages.filter((p) => p.brand === brand).sort((a, b) => a.sort - b.sort);
  const contact = contacts.find((c) => c.id === contactId);
  const total = useMemo(() => items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0) * (1 + (Number(it.tax_rate) || 0) / 100), 0), [items]);

  const toggle = (arr: number[], set: (v: number[]) => void, id: number) => set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const slotItemLabel = (s: AdSlotRow) => (s.rate > 0 ? `Slot ${s.name} (${s.size})` : `Slot ${s.name} (${s.size}) — hubungi tim iklan`);
  const addSlotItem = (s: AdSlotRow) => {
    if (items.some((it) => (it.description || "").startsWith(`Slot ${s.name} (`))) return;
    setItems((arr) => [...arr, { description: slotItemLabel(s), qty: 1, unit: s.rate > 0 ? "bulan" : "kesepakatan", price: s.rate, discount: 0, tax_rate: s.rate > 0 ? 11 : 0 }]);
  };

  const save = (goDetail?: boolean) => {
    setError("");
    startTransition(async () => {
      try {
        const out = await unwrap(saveProposal({
          id: docId || undefined, brand, doc_date: docDate, contact_id: contactId, title, periode,
          validity_days: validity, payment_terms: paymentTerms, catatan,
          package_ids: packageIds, slot_ids: slotIds, items,
        }));
        setDocId(out.id);
        setSavedMsg(true);
        setTimeout(() => setSavedMsg(false), 2500);
        if (goDetail || isNew) router.push(`/proposal/${out.id}`);
        else router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal menyimpan proposal.");
      }
    });
  };

  const changeStatus = (s: string) => {
    if (!docId) return;
    startTransition(async () => {
      try { await unwrap(setProposalStatus(docId, s)); setStatus(s); router.refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Gagal mengubah status."); }
    });
  };

  const toInvoice = () => {
    if (!docId) return;
    startTransition(async () => {
      try { const out = await unwrap(proposalToInvoice(docId)); router.push(`/invoice/${out.invoiceId}`); } catch (e) { setError(e instanceof Error ? e.message : "Gagal membuat invoice."); }
    });
  };

  const remove = () => {
    if (!docId) return;
    if (!window.confirm("Hapus proposal ini?")) return;
    startTransition(async () => { await unwrap(deleteProposal(docId)); router.push("/proposal"); });
  };

  // Jumlah lembar pratinjau: 5 lembar dasar + 1 lembar paket momen bila ada
  // paket momen yang ditawarkan (punya halaman format A–D sendiri).
  const hasMomentPage = brandPackages.some(
    (p) => packageIds.includes(p.id) && (Boolean(p.moment_detail) || isMomentPackage(p))
  );
  const sheetCount = hasMomentPage ? 6 : 5;

  const previewDoc = {
    doc_no: docId ? doc.doc_no : "PNW-2026-—",
    doc_date: docDate, brand, title,
    contact: contact ? { name: contact.name, company_name: contact.company_name, address: contact.address, email: contact.email, phone: contact.phone } : undefined,
    meta: { type: "penawaran", periode, validity_days: validity, payment_terms: paymentTerms, catatan, package_ids: packageIds, slot_ids: slotIds, selected_items: items },
  };

  return (
    <>
      <div className="no-print sticky top-0 z-40 flex flex-wrap items-center gap-2 border-b border-[#1f2a44]/10 bg-[#fbf7f0] px-4 py-3 lg:px-7">
        <Link href="/proposal" className="btn btn-ghost btn-sm"><ChevronLeft className="h-4 w-4" /> Proposal</Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-extrabold text-[#1f2a44]">{docId ? doc.doc_no : "Proposal baru"} <span className="font-medium text-[#5b6478]">· {title}</span></p>
          <div className="mt-0.5 flex items-center gap-2">
            <span className={`badge ${docStatusClass(status)}`}>{docStatusLabel(status)}</span>
            {savedMsg && <span className="text-[11px] font-bold text-emerald-600">Tersimpan ✓</span>}
          </div>
        </div>
        <div className="flex rounded-lg bg-[#1f2a44]/8 p-0.5 lg:hidden">
          <button type="button" onClick={() => setTab("edit")} className={`rounded-md px-2.5 py-1 text-xs font-bold ${tab === "edit" ? "bg-white text-[#1f2a44] shadow-sm" : "text-[#5b6478]"}`}>Edit</button>
          <button type="button" onClick={() => setTab("preview")} className={`rounded-md px-2.5 py-1 text-xs font-bold ${tab === "preview" ? "bg-white text-[#1f2a44] shadow-sm" : "text-[#5b6478]"}`}>Pratinjau</button>
        </div>
        <button type="button" onClick={() => save()} disabled={pending} className="btn btn-primary btn-sm"><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan"}</button>
        <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm"><Printer className="h-4 w-4" /> Cetak</button>
      </div>

      {error && <div className="no-print mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 lg:mx-7">{error}</div>}

      <div className="doc-grid grid flex-1 gap-0 xl:grid-cols-[minmax(0,470px)_minmax(0,1fr)]">
        {/* EDITOR */}
        <div className={`no-print border-r border-[#1f2a44]/8 p-4 lg:p-6 ${tab === "preview" ? "hidden xl:block" : ""}`}>
          {docId > 0 && (
            <div className="card mb-4 p-4">
              <div className="flex flex-wrap gap-1.5">
                {[{ s: "terkirim", label: "Kirim", icon: Send }, { s: "disetujui", label: "Disetujui", icon: CheckCircle2 }, { s: "ditolak", label: "Ditolak", icon: XCircle }].map(({ s, label, icon: Icon }) => (
                  <button key={s} type="button" onClick={() => changeStatus(s)} disabled={pending} className={`btn btn-sm ${status === s ? "btn-primary" : "btn-outline"}`}><Icon className="h-3.5 w-3.5" /> {label}</button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#1f2a44]/8 pt-3">
                <button type="button" onClick={toInvoice} disabled={pending} className="btn btn-gold btn-sm"><ArrowRightLeft className="h-3.5 w-3.5" /> Buat Invoice dari Proposal</button>
                <button type="button" onClick={remove} disabled={pending} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash className="h-3.5 w-3.5" /> Hapus</button>
              </div>
            </div>
          )}

          <div className="card mb-4 p-4">
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Brand & Penerima</h3>
            <div className="grid grid-cols-2 gap-2">
              {(["bestari-kids", "swara-bestari"] as BrandKey[]).map((k) => (
                <button key={k} type="button" onClick={() => setBrand(k)} className={`rounded-xl border-2 px-3 py-2.5 text-left text-xs font-bold transition ${brand === k ? (k === "bestari-kids" ? "border-[#a63d28] bg-[#faf0eb] text-[#a63d28]" : "border-[#b08736] bg-[#f7f0dd] text-[#7d5c22]") : "border-[#1f2a44]/10 bg-white text-[#5b6478] hover:border-[#1f2a44]/25"}`}>
                  <span className={`block text-sm ${k === "bestari-kids" ? "font-bk-display" : "font-sb-display"}`}>{brands[k].name}</span>
                  <span className="mt-0.5 block text-[10px] font-medium">{brands[k].tagline}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <ContactPicker
                  contacts={contacts}
                  value={contactId}
                  onChange={setContactId}
                  defaultType="customer"
                  noneLabel="— Calon mitra (umum) —"
                  label="Ditujukan kepada"
                  hint={contact ? `Proposal ini ditujukan kepada ${contact.name}${contact.company_name && contact.company_name !== contact.name ? ` — ${contact.company_name}` : ""}.` : "Belum ada calon mitra. Pilih dari daftar atau tambahkan pelanggan/vendor/mitra baru."}
                />
                {contact && (
                  <div className="mt-1.5 rounded-lg bg-[#faf7f0] px-3 py-2 text-[11px] leading-snug text-[#5b6478]">
                    {[contact.company_name, contact.address, contact.city].filter(Boolean).join(" · ")}
                    {(contact.email || contact.phone) ? <span className="block">{[contact.email, contact.phone].filter(Boolean).join(" · ")}</span> : null}
                  </div>
                )}
              </div>
              <div className="col-span-2"><label className="label">Judul proposal</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
              <div><label className="label">Tanggal</label><input type="date" className="input" value={docDate} onChange={(e) => setDocDate(e.target.value)} /></div>
              <div><label className="label">Berlaku (hari)</label><input type="number" className="input" value={validity} onChange={(e) => setValidity(Number(e.target.value))} /></div>
              <div><label className="label">Periode penayangan</label><input className="input" value={periode} onChange={(e) => setPeriode(e.target.value)} placeholder="mis. Januari – Maret 2027" /></div>
              <div><label className="label">Skema pembayaran</label><input className="input" value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} /></div>
              <div className="col-span-2"><label className="label">Catatan tambahan</label><textarea className="textarea" rows={2} value={catatan} onChange={(e) => setCatatan(e.target.value)} /></div>
            </div>
          </div>

          <div className="card mb-4 p-4">
            <h3 className="mb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Peta Slot Iklan — {brands[brand as BrandKey]?.name}</h3>
            <p className="mb-3 text-[11px] text-[#5f6a7d]">Pilih slot yang ditawarkan: slot terpilih disorot pada peta halaman situs di proposal.</p>
            <div className="space-y-1.5">
              {brandSlots.map((s) => {
                const on = slotIds.includes(s.id);
                return (
                  <div key={s.id} className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${on ? "border-[#a63d28] bg-[#faf0eb]" : "border-[#1f2a44]/10 bg-white"}`}>
                    <input type="checkbox" checked={on} onChange={() => { toggle(slotIds, setSlotIds, s.id); if (!on) addSlotItem(s); else setItems((arr) => arr.filter((it) => !(it.description || "").startsWith(`Slot ${s.name} (`))); }} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-[#1f2a44]">{s.name}</p>
                      <p className="truncate text-[10px] text-[#5f6a7d]">{s.size} · {s.placement}</p>
                    </div>
                    <span className={`shrink-0 text-[11px] font-bold ${s.rate > 0 ? "text-[#7d5c22]" : "italic text-[#5b6478]"}`}>{s.rate > 0 ? formatRp(s.rate) : "Hubungi tim iklan"}</span>
                  </div>
                );
              })}
            </div>

            <h3 className="mt-5 mb-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Paket kemitraan &amp; paket momen yang ditawarkan</h3>
            <p className="mb-2 text-[11px] text-[#5f6a7d]">Paket momen (Nataru, Ramadan–Idul Fitri, HUT RI, Hari Anak, Hari Guru, wisuda) tampil dengan format baku A–D di halaman khusus proposal.</p>
            <div className="grid grid-cols-1 gap-1.5">
              {[...brandPackages].sort((a, b) => Number(Boolean(b.moment_detail)) - Number(Boolean(a.moment_detail)) || a.sort - b.sort || a.id - b.id).map((p) => {
                const on = packageIds.includes(p.id);
                const moment = Boolean(p.moment_detail) || isMomentPackage(p);
                const itemLabel = `Paket ${p.name}${p.tier ? ` — ${p.tier}` : ""}`;
                const hasItem = items.some((it) => (it.description || "").startsWith(`Paket ${p.name}`));
                const togglePkg = () => {
                  toggle(packageIds, setPackageIds, p.id);
                  if (!on) {
                    if (!hasItem) setItems((arr) => [...arr, { description: itemLabel, qty: 1, unit: "paket", price: p.price, discount: 0, tax_rate: 0, account_code: "41200" }]);
                  } else {
                    setItems((arr) => arr.filter((it) => !(it.description || "").startsWith(`Paket ${p.name}`)));
                  }
                };
                return (
                  <label key={p.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${on ? "border-[#b08736] bg-[#f7f0dd]" : "border-[#1f2a44]/10 bg-white"}`}>
                    <input type="checkbox" checked={on} onChange={togglePkg} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate font-bold text-[#1f2a44]">
                      {moment && <span className="mr-1 rounded bg-[#a63d28]/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#a63d28]">Momen</span>}
                      {p.name} <span className="font-normal text-[#5f6a7d]">· {p.tier}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-[#7d5c22]">{formatRp(p.price)} {p.period}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="card mb-4 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Rincian item penawaran</h3>
              <button type="button" onClick={() => setItems((arr) => [...arr, { description: "", qty: 1, unit: "paket", price: 0, discount: 0, tax_rate: 11 }])} className="btn btn-outline btn-sm"><Plus className="h-3.5 w-3.5" /> Tambah item</button>
            </div>
            <div className="space-y-2">
              {items.map((it, i) => (
                <div key={i} className="rounded-xl border border-[#1f2a44]/10 bg-white p-2.5">
                  <div className="flex gap-2">
                    <input className="input flex-1 !py-1.5 text-xs" value={it.description} placeholder="Nama item / layanan" onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, description: e.target.value } : x)))} />
                    <button type="button" onClick={() => setItems((arr) => arr.filter((_, idx) => idx !== i))} className="text-rose-500 hover:text-rose-700"><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    <div><label className="label !text-[9px]">Qty</label><input type="number" className="input !px-1.5 !py-1 text-xs" value={it.qty} onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, qty: Number(e.target.value) } : x)))} /></div>
                    <div><label className="label !text-[9px]">Satuan</label><input className="input !px-1.5 !py-1 text-xs" value={it.unit} onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, unit: e.target.value } : x)))} /></div>
                    <div><label className="label !text-[9px]">Harga</label><input type="number" className="input !px-1.5 !py-1 text-xs" value={it.price} onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, price: Number(e.target.value) } : x)))} /></div>
                    <div><label className="label !text-[9px]">PPN %</label><input type="number" className="input !px-1.5 !py-1 text-xs" value={it.tax_rate} onChange={(e) => setItems((arr) => arr.map((x, idx) => (idx === i ? { ...x, tax_rate: Number(e.target.value) } : x)))} /></div>
                  </div>
                </div>
              ))}
              {items.length === 0 && <p className="rounded-lg border border-dashed border-[#1f2a44]/15 px-3 py-3 text-center text-xs italic text-[#5f6a7d]">Belum ada item. Pilih slot di atas untuk menambahkan item otomatis.</p>}
            </div>
            {items.length > 0 && (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#faf7f0] px-3 py-2 text-sm font-extrabold text-[#1f2a44]">
                <span>Total estimasi (+PPN)</span><span className="tabular-nums">{formatRp(total)}</span>
              </div>
            )}
          </div>
        </div>

        {/* PRATINJAU */}
        <div className={`print-area bg-[#e9e3d6] p-3 lg:p-6 ${tab === "edit" ? "hidden xl:block print:block" : ""}`}>
          <div className="no-print mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5b6478]">Pratinjau proposal · {brandObj.name} · {sheetCount} halaman A4</p>
            <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm"><Eye className="h-3.5 w-3.5" /> Cetak PDF</button>
          </div>
          <div className="sheet-zoom mx-auto w-fit space-y-6">
            <ProposalDoc doc={previewDoc} brand={brandObj} company={company} slots={slots} packages={packages} ledger={ledgers[brand] ?? null} />
          </div>
        </div>
      </div>
    </>
  );
}
