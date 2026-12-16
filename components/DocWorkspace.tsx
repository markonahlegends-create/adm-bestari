"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus, Trash2, Printer, Save, ChevronLeft, CheckCircle2, Send, XCircle, Copy,
  FileText, ReceiptText, Truck, ClipboardList, Wallet, ArrowRightLeft, CreditCard, Banknote, Eye, PenLine,
} from "lucide-react";
import type { Brand, BrandKey, Company, Contact, Product, Account, DocumentRow, InvoiceItem, AdSlotRow, PackageRow } from "@/lib/types";
import { formatRp, formatNumber, formatDateShort, docStatusLabel, docStatusClass, terbilang } from "@/lib/format";
import { addDays } from "@/lib/dates";
import ContactPicker from "@/components/ContactPicker";
import { Kop } from "@/components/docs/Kop";
import { InvoiceSheet, ReceiptSheet, NotaSheet, DeliverySheet } from "@/components/docs/InvoiceSheet";
import { LampiranSheet } from "@/components/docs/LampiranSheet";
import { NataruLetterSheet, SlotCaptureSheet } from "@/components/docs/PenawaranNataruSheet";
import { adaIklan, fotoList, pilihBukti, slotDariItem, slotList, labelTarif } from "@/lib/bukti-iklan";
import { NATARU_HARGA_BAKU, nomorPenawaran, tujuanPenawaran } from "@/lib/penawaran-nataru";
import { saveDocument, setDocumentStatus, deleteDocument, addPayment, deletePayment, convertDocument, duplicateDocument } from "@/app/actions/documents";

interface Props {
  kind: "invoice" | "quote" | "receipt" | "nota" | "delivery" | "po" | "bill";
  doc: DocumentRow & { items_parsed: InvoiceItem[]; meta_parsed: Record<string, unknown> };
  brands: Record<BrandKey, Brand>;
  company: Company;
  contacts: Contact[];
  products: Product[];
  accounts: Account[];
  payments: { id: number; pay_date: string; amount: number; method: string; account_code: string; reference: string; notes: string }[];
  slots?: AdSlotRow[];
  packages?: PackageRow[];
  isNew?: boolean;
}

const KIND_META: Record<string, { title: string; sheetTitle: string; subtitle: string; base: string; statuses: string[] }> = {
  invoice: { title: "Invoice", sheetTitle: "Invoice", subtitle: "Faktur Penjualan", base: "/invoice", statuses: ["draft", "terkirim", "sebagian", "lunas", "jatuh_tempo", "batal"] },
  bill: { title: "Faktur Pembelian", sheetTitle: "Faktur Pembelian", subtitle: "Tagihan Vendor", base: "/pembelian", statuses: ["draft", "terkirim", "sebagian", "lunas", "jatuh_tempo", "batal"] },
  quote: { title: "Penawaran", sheetTitle: "Penawaran Harga", subtitle: "Quotation", base: "/penawaran", statuses: ["draft", "terkirim", "disetujui", "ditolak"] },
  po: { title: "Pesanan Pembelian", sheetTitle: "Pesanan Pembelian", subtitle: "Purchase Order", base: "/pembelian/pesanan", statuses: ["draft", "dikirim", "diterima", "batal"] },
  receipt: { title: "Kuitansi", sheetTitle: "Kuitansi", subtitle: "Tanda Terima Pembayaran", base: "/kuitansi", statuses: ["terkirim"] },
  nota: { title: "Nota", sheetTitle: "Nota", subtitle: "Nota Penjualan", base: "/nota", statuses: ["terkirim", "lunas", "batal"] },
  delivery: { title: "Surat Jalan", sheetTitle: "Surat Jalan", subtitle: "Bukti Pengiriman Barang", base: "/surat-jalan", statuses: ["dikirim", "diterima", "batal"] },
};

const STATUS_BTN: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }> = {
  draft: { label: "Draft", icon: PenLine, tone: "btn-outline" },
  terkirim: { label: "Kirim", icon: Send, tone: "btn-primary" },
  lunas: { label: "Tandai Lunas", icon: CheckCircle2, tone: "btn-brand" },
  sebagian: { label: "Dibayar Sebagian", icon: Wallet, tone: "btn-outline" },
  jatuh_tempo: { label: "Jatuh Tempo", icon: XCircle, tone: "btn-outline" },
  batal: { label: "Batalkan", icon: XCircle, tone: "btn-ghost" },
  disetujui: { label: "Setujui", icon: CheckCircle2, tone: "btn-brand" },
  ditolak: { label: "Tolak", icon: XCircle, tone: "btn-ghost" },
  dikirim: { label: "Kirim", icon: Send, tone: "btn-primary" },
  diterima: { label: "Diterima", icon: CheckCircle2, tone: "btn-brand" },
};

export default function DocWorkspace({ kind, doc, brands, company, contacts, products, accounts, payments, slots = [], packages = [], isNew }: Props) {
  const meta = KIND_META[kind];
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<"edit" | "preview">(isNew ? "edit" : "edit");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const [brand, setBrand] = useState(doc.brand || "bestari-kids");
  const [docDate, setDocDate] = useState(doc.doc_date || new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(doc.due_date || addDays(doc.doc_date || new Date().toISOString().slice(0, 10), 14));
  const [contactId, setContactId] = useState<number | null>(doc.contact_id);
  const [title, setTitle] = useState(doc.title || "");
  const [refNo, setRefNo] = useState(doc.ref_no || "");
  const [notes, setNotes] = useState(doc.notes || "");
  const [terms, setTerms] = useState(doc.terms || "");
  const [status, setStatus] = useState(doc.status || (kind === "invoice" || kind === "bill" || kind === "quote" || kind === "po" ? "draft" : "terkirim"));
  const [items, setItems] = useState<InvoiceItem[]>(
    (doc.items_parsed && doc.items_parsed.length ? doc.items_parsed : [{ description: "", qty: 1, unit: "paket", price: 0, discount: 0, tax_rate: 11, account_code: kind === "bill" ? "61800" : "41100" }])
  );
  const [extra, setExtra] = useState<Record<string, string>>({
    for_invoice: String(doc.meta_parsed?.for_invoice ?? ""),
    method: String(doc.meta_parsed?.method ?? "Transfer Bank"),
    account: String(doc.meta_parsed?.account ?? ""),
    tunai: String(doc.meta_parsed?.tunai ?? ""),
    tgl_kirim: String(doc.meta_parsed?.tgl_kirim ?? ""),
    pengirim: String(doc.meta_parsed?.pengirim ?? ""),
    kendaraan: String(doc.meta_parsed?.kendaraan ?? ""),
    alamat_kirim: String(doc.meta_parsed?.alamat_kirim ?? ""),
    po_no: String(doc.meta_parsed?.po_no ?? ""),
  });

  // Dialog pembayaran
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({ pay_date: new Date().toISOString().slice(0, 10), amount: 0, method: "Transfer Bank", account_code: "11020", reference: "", notes: "" });

  // Lampiran bukti tayang: seluruh slot brand + screenshot milik mitra yang dituju.
  // Default: aktif pada invoice yang memang memuat iklan (mitra punya bukti / item berupa slot).
  const buktiAwal = pilihBukti(
    doc.brand || "bestari-kids",
    String(doc.meta_parsed?.lampiran_mitra ?? contacts.find((c) => c.id === doc.contact_id)?.name ?? ""),
    slotDariItem(doc.brand, (doc.items_parsed || []).map((it) => it.description || "")),
  );
  const itemIklan = adaIklan((doc.items_parsed || []).map((it) => it.description || ""));
  const defaultLampiranOn = kind === "invoice" ? (buktiAwal.length > 0 || itemIklan ? "1" : "0") : "0";
  const [lampiranOn, setLampiranOn] = useState(
    String(doc.meta_parsed?.lampiran_on ?? defaultLampiranOn) === "1",
  );
  const [lampiranMitra, setLampiranMitra] = useState(String(doc.meta_parsed?.lampiran_mitra ?? ""));
  const [lampiranSel, setLampiranSel] = useState<string[] | null>(() => {
    const saved = doc.meta_parsed?.lampiran;
    if (Array.isArray(saved) && saved.length) {
      const srcs = saved.map((row) => String((row as { src?: string } | null)?.src ?? "")).filter(Boolean);
      if (srcs.length) return srcs;
    }
    return null; // null = otomatis mengikuti mitra & item tagihan
  });
  const supportsLampiran = kind !== "receipt" && kind !== "nota" && kind !== "delivery";

  // ── Format penawaran Nataru (PAKET IKLAN 3 IN 1) — khusus dokumen penawaran.
  //    Isi surat memakai naskah baku; nomor & tujuan diisi otomatis.
  const nataruDidukung = kind === "quote";
  const [formatNataru, setFormatNataru] = useState(nataruDidukung && String(doc.meta_parsed?.template ?? "") === "nataru");
  const [nataruHarga, setNataruHarga] = useState(
    Number(doc.meta_parsed?.nataru_harga ?? NATARU_HARGA_BAKU) || NATARU_HARGA_BAKU,
  );
  const [nataruKontak, setNataruKontak] = useState(String(doc.meta_parsed?.nataru_kontak ?? ""));
  const [nataruEmail, setNataruEmail] = useState(String(doc.meta_parsed?.nataru_email ?? ""));
  const showNataru = nataruDidukung && formatNataru;

  const contact = contacts.find((c) => c.id === contactId);
  const brandObj = brands[(brand as BrandKey) in brands ? (brand as BrandKey) : "bestari-kids"];

  // ── Lampiran bukti tayang: mitra pada invoice menentukan screenshot yang dipakai.
  const mitraLampiran = (lampiranMitra || contact?.name || "").trim();
  const slotTagihan = useMemo(
    () => slotDariItem(brand, items.map((it) => it.description || "")),
    [brand, items],
  );
  const fotoTersedia = useMemo(() => fotoList(brand), [brand]);
  const buktiOtomatis = useMemo(
    () => pilihBukti(brand, mitraLampiran, slotTagihan),
    [brand, mitraLampiran, slotTagihan],
  );
  // Pada penawaran Nataru cukup satu halaman lampiran bukti (4 tangkapan layar),
  // dipilih dari materi mitra; bila belum ada, pakai foto tayang yang tersedia.
  const buktiNataru = useMemo(
    () => (buktiOtomatis.length ? buktiOtomatis : fotoTersedia).slice(0, 4),
    [buktiOtomatis, fotoTersedia],
  );
  const lampiranList = useMemo(
    () =>
      lampiranSel
        ? fotoTersedia.filter((f) => lampiranSel.includes(f.src))
        : showNataru
          ? buktiNataru
          : buktiOtomatis,
    [lampiranSel, fotoTersedia, buktiOtomatis, buktiNataru, showNataru],
  );
  const lampiranOtomatis = lampiranSel === null;
  // Nama mitra berubah → tangkapan layar mengikuti mitra tersebut (pilihan otomatis).
  const mitraSebelum = useRef(mitraLampiran);
  useEffect(() => {
    if (mitraSebelum.current !== mitraLampiran) {
      mitraSebelum.current = mitraLampiran;
      setLampiranSel(null);
    }
  }, [mitraLampiran]);
  const toggleLampiran = (src: string) =>
    setLampiranSel((prev) => {
      const base = prev ?? buktiOtomatis.map((f) => f.src);
      return base.includes(src) ? base.filter((s) => s !== src) : [...base, src];
    });
  const jumlahSlot = slotList(brand).length;
  const slotMitra = useMemo(() => buktiOtomatis.map((f) => f.slot), [buktiOtomatis]);
  const showLampiran = supportsLampiran && (lampiranOn || showNataru);
  const nomorNataru = nomorPenawaran(doc.doc_no, docDate, brand);
  const tujuanNataru = tujuanPenawaran(contact);
  const lampiranPages = useMemo(() => {
    const chunks: typeof lampiranList[] = [];
    for (let i = 0; i < lampiranList.length; i += 4) chunks.push(lampiranList.slice(i, i + 4));
    return chunks.length ? chunks : [[] as typeof lampiranList];
  }, [lampiranList]);

  const totals = useMemo(() => {
    let sub = 0, disc = 0, tax = 0;
    for (const it of items) {
      const gross = (Number(it.qty) || 0) * (Number(it.price) || 0);
      const d = Math.min(Number(it.discount) || 0, gross);
      sub += gross; disc += d;
      tax += ((gross - d) * (Number(it.tax_rate) || 0)) / 100;
    }
    return { sub, disc, tax, total: sub - disc + tax };
  }, [items]);

  const setItem = (i: number, patch: Partial<InvoiceItem>) => setItems((arr) => arr.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const addItem = () => setItems((arr) => [...arr, { description: "", qty: 1, unit: "paket", price: 0, discount: 0, tax_rate: kind === "bill" ? 0 : 11, account_code: kind === "bill" ? "61800" : "41100" }]);
  const removeItem = (i: number) => setItems((arr) => arr.filter((_, idx) => idx !== i));

  const pickProduct = (i: number, productId: string) => {
    const p = products.find((x) => String(x.id) === productId);
    if (!p) return;
    setItem(i, { description: p.name, qty: 1, unit: p.unit, price: p.price, product_id: p.id, tax_rate: p.taxable ? 11 : 0, discount: 0 });
  };

  // Slot iklan & paket kemitraan milik brand terpilih (dipakai picker di kartu item).
  const brandSlots = slots.filter((sl) => sl.brand === brand);
  const brandPackages = packages.filter((pk) => pk.brand === brand);
  const pickCatalog = (i: number, value: string) => {
    const [type, rawId] = value.split(":");
    if (type === "slot") {
      const sl = slots.find((x) => String(x.id) === rawId);
      if (!sl) return;
      setItem(i, {
        description: `Iklan ${sl.name} (${sl.size || sl.placement})${sl.rate > 0 ? "" : " — hubungi tim iklan"}`,
        qty: 1,
        unit: sl.rate > 0 ? "bulan" : "kesepakatan",
        price: sl.rate,
        discount: 0,
        tax_rate: sl.rate > 0 ? 11 : 0,
        product_id: null,
        account_code: "41100",
      });
    } else if (type === "pkg") {
      const pk = packages.find((x) => String(x.id) === rawId);
      if (!pk) return;
      setItem(i, { description: `Paket ${pk.name} — ${pk.tier}`, qty: 1, unit: "paket", price: pk.price, discount: 0, tax_rate: 11, product_id: null, account_code: "41200" });
    }
  };

  const buildMeta = () => {
    const m: Record<string, unknown> = { ...(doc.meta_parsed ?? {}) };
    for (const [k, v] of Object.entries(extra)) {
      if (v !== "") m[k] = k === "tunai" ? Number(v) || 0 : v;
    }
    m.lampiran_on = lampiranOn ? "1" : "0";
    m.lampiran_mitra = mitraLampiran;
    if (lampiranList.length > 0) m.lampiran = lampiranList;
    else delete m.lampiran;
    if (nataruDidukung) {
      m.template = formatNataru ? "nataru" : "katalog";
      m.nataru_harga = nataruHarga;
      if (nataruKontak.trim()) m.nataru_kontak = nataruKontak.trim();
      else delete m.nataru_kontak;
      if (nataruEmail.trim()) m.nataru_email = nataruEmail.trim();
      else delete m.nataru_email;
    }
    return m;
  };

  const save = (statusOverride?: string) => {
    setError("");
    const nextStatus = statusOverride ?? status;
    startTransition(async () => {
      try {
        const out = await unwrap(saveDocument({
          id: doc.id && doc.id > 0 ? doc.id : undefined,
          kind, brand, contact_id: contactId, doc_date: docDate, due_date: dueDate, status: nextStatus,
          title, ref_no: refNo, items, notes, terms, meta: buildMeta(),
        }));
        setStatus(nextStatus);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
        if (isNew || !doc.id) router.replace(`${meta.base}/${out.id}`);
        else router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal menyimpan dokumen.");
      }
    });
  };

  const changeStatus = (s: string) => {
    setError("");
    startTransition(async () => {
      try {
        await unwrap(setDocumentStatus(doc.id, s));
        setStatus(s);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal mengubah status.");
      }
    });
  };

  const remove = () => {
    if (!window.confirm("Hapus dokumen ini? Jurnal dan pembayaran terkait akan ikut dihapus.")) return;
    startTransition(async () => {
      await unwrap(deleteDocument(doc.id));
      router.push(meta.base);
    });
  };

  const convert = (target: "invoice" | "receipt" | "delivery" | "nota" | "bill") => {
    startTransition(async () => {
      try {
        const out = await unwrap(convertDocument(doc.id, target));
        router.push(`${target === "invoice" ? "/invoice" : target === "receipt" ? "/kuitansi" : target === "delivery" ? "/surat-jalan" : target === "nota" ? "/nota" : "/pembelian"}/${out.id}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal mengonversi dokumen.");
      }
    });
  };

  const submitPayment = () => {
    startTransition(async () => {
      try {
        await unwrap(addPayment({ document_id: doc.id, ...payForm, amount: Number(payForm.amount) || 0 }));
        setPayOpen(false);
        setPayForm({ ...payForm, amount: 0, reference: "", notes: "" });
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal mencatat pembayaran.");
      }
    });
  };

  const previewDoc = {
    ...doc,
    doc_no: doc.doc_no || "(otomatis)",
    brand, doc_date: docDate, due_date: dueDate, title, notes, terms,
    items_parsed: items, subtotal: totals.sub, discount_total: totals.disc, tax_total: totals.tax, total: totals.total,
    meta_parsed: { ...buildMeta(), ...(kind === "delivery" ? { tgl_kirim: extra.tgl_kirim } : {}) },
  };
  const outstanding = Math.max(0, totals.total - (doc.paid || 0));
  const isSales = kind === "invoice" || kind === "quote" || kind === "nota" || kind === "receipt";
  const canPay = (kind === "invoice" || kind === "bill") && status !== "draft" && outstanding > 0.5;

  return (
    <>
      {/* Toolbar */}
      <div className="no-print sticky top-0 z-40 border-b border-[#1f2a44]/10 bg-[#fbf7f0]">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 lg:px-7">
          <Link href={meta.base} className="btn btn-ghost btn-sm">
            <ChevronLeft className="h-4 w-4" /> {meta.title}
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-[#1f2a44]">
              {doc.doc_no || "Dokumen baru"} {title ? <span className="font-medium text-[#5b6478]">· {title}</span> : null}
            </p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className={`badge ${docStatusClass(status)}`}>{docStatusLabel(status)}</span>
              {saved && <span className="text-[11px] font-bold text-emerald-600">Tersimpan ✓</span>}
            </div>
          </div>

          <div className="flex rounded-lg bg-[#1f2a44]/8 p-0.5 lg:hidden">
            <button type="button" onClick={() => setTab("edit")} className={`rounded-md px-2.5 py-1 text-xs font-bold ${tab === "edit" ? "bg-white text-[#1f2a44] shadow-sm" : "text-[#5b6478]"}`}>Edit</button>
            <button type="button" onClick={() => setTab("preview")} className={`rounded-md px-2.5 py-1 text-xs font-bold ${tab === "preview" ? "bg-white text-[#1f2a44] shadow-sm" : "text-[#5b6478]"}`}>Pratinjau</button>
          </div>

          <button type="button" onClick={() => save()} disabled={pending} className="btn btn-primary btn-sm">
            <Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan"}
          </button>
          <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm">
            <Printer className="h-4 w-4" /> Cetak
          </button>
        </div>
      </div>

      {error && (
        <div className="no-print mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 lg:mx-7">{error}</div>
      )}

      <div className="doc-grid grid flex-1 gap-0 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
        {/* ── PANEL EDITOR ─────────────────────────────── */}
        <div className={`no-print border-r border-[#1f2a44]/8 p-4 lg:p-6 ${tab === "preview" ? "hidden lg:block" : ""}`}>
          {/* Status & aksi */}
          <div className="card mb-4 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {meta.statuses.map((s) => {
                const cfg = STATUS_BTN[s];
                if (!cfg) return null;
                const Icon = cfg.icon;
                const active = status === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => changeStatus(s)}
                    disabled={pending || !doc.id}
                    className={`btn btn-sm ${active ? "btn-primary" : "btn-outline"}`}
                    title={`Ubah status menjadi ${docStatusLabel(s)}`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {cfg.label}
                  </button>
                );
              })}
            </div>
            {kind === "invoice" && doc.id > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#1f2a44]/8 pt-3">
                {status !== "draft" && status !== "batal" && outstanding > 0.5 && (
                  <button type="button" onClick={() => { setPayForm((f) => ({ ...f, amount: outstanding })); setPayOpen(true); }} className="btn btn-gold btn-sm">
                    <CreditCard className="h-3.5 w-3.5" /> Catat Pembayaran
                  </button>
                )}
                {canPay && (
                  <button type="button" onClick={() => changeStatus("lunas")} className="btn btn-outline btn-sm">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Lunas
                  </button>
                )}
                <button type="button" onClick={() => convert("receipt")} className="btn btn-outline btn-sm"><ReceiptText className="h-3.5 w-3.5" /> → Kuitansi</button>
                <button type="button" onClick={() => convert("delivery")} className="btn btn-outline btn-sm"><Truck className="h-3.5 w-3.5" /> → Surat Jalan</button>
                <button type="button" onClick={() => convert("nota")} className="btn btn-outline btn-sm"><ClipboardList className="h-3.5 w-3.5" /> → Nota</button>
              </div>
            )}
            {kind === "quote" && doc.id > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#1f2a44]/8 pt-3">
                <button type="button" onClick={() => convert("invoice")} className="btn btn-gold btn-sm"><ArrowRightLeft className="h-3.5 w-3.5" /> Buat Invoice dari Penawaran</button>
              </div>
            )}
            {kind === "po" && doc.id > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#1f2a44]/8 pt-3">
                <button type="button" onClick={() => convert("bill")} className="btn btn-gold btn-sm"><ArrowRightLeft className="h-3.5 w-3.5" /> Konversi ke Faktur Pembelian</button>
              </div>
            )}
            {doc.id > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#1f2a44]/8 pt-3">
                <button type="button" onClick={() => startTransition(async () => { const out = await unwrap(duplicateDocument(doc.id)); router.push(`${meta.base}/${out.id}`); })} className="btn btn-ghost btn-sm"><Copy className="h-3.5 w-3.5" /> Duplikat</button>
                <button type="button" onClick={remove} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /> Hapus</button>
              </div>
            )}
          </div>

          {/* Info dokumen */}
          <div className="card mb-4 p-4">
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Informasi {meta.title}</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Kop / Brand</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["bestari-kids", "swara-bestari"] as BrandKey[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setBrand(k)}
                      className={`rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                        brand === k ? (k === "bestari-kids" ? "border-[#a63d28] bg-[#faf0eb] text-[#a63d28]" : "border-[#b08736] bg-[#f7f0dd] text-[#7d5c22]") : "border-[#1f2a44]/10 bg-white text-[#5b6478] hover:border-[#1f2a44]/25"
                      }`}
                    >
                      {brands[k].name}
                      <span className="block text-[10px] font-medium">{brands[k].tagline}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2">
                <ContactPicker
                  contacts={contacts}
                  value={contactId}
                  onChange={setContactId}
                  defaultType={kind === "bill" || kind === "po" ? "vendor" : "customer"}
                  noneLabel="— Umum / tanpa kontak —"
                  label={kind === "bill" || kind === "po" ? "Kepada (Vendor / Pemasok)" : kind === "receipt" || kind === "nota" || kind === "delivery" ? "Kepada (Pelanggan)" : "Kepada (Pelanggan / Mitra)"}
                  hint={contact ? `Dokumen ini ditujukan kepada ${contact.name}${contact.company_name && contact.company_name !== contact.name ? ` — ${contact.company_name}` : ""}.` : "Belum ada penerima. Pilih dari daftar atau tambahkan pelanggan/vendor/mitra baru."}
                />
                {contact && (
                  <div className="mt-1.5 rounded-lg bg-[#faf7f0] px-3 py-2 text-[11px] leading-snug text-[#5b6478]">
                    {[contact.company_name, contact.address, contact.city].filter(Boolean).join(" · ")}
                    {(contact.email || contact.phone) ? <span className="block">{[contact.email, contact.phone].filter(Boolean).join(" · ")}</span> : null}
                  </div>
                )}
              </div>
              <div>
                <label className="label">Tanggal dokumen</label>
                <input type="date" className="input" value={docDate} onChange={(e) => setDocDate(e.target.value)} />
              </div>
              <div>
                <label className="label">{kind === "receipt" || kind === "nota" ? "Tanggal jatuh tempo (opsional)" : "Jatuh tempo"}</label>
                <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Perihal / Judul</label>
                <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="mis. Penempatan Billboard & Square — Kampanye Akhir Tahun" />
              </div>
              {kind !== "receipt" && kind !== "nota" && kind !== "delivery" && (
                <div>
                  <label className="label">Referensi / No. PO</label>
                  <input className="input" value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="Opsional" />
                </div>
              )}
              {kind === "invoice" && (
                <div>
                  <label className="label">No. PO pelanggan</label>
                  <input className="input" value={extra.po_no} onChange={(e) => setExtra({ ...extra, po_no: e.target.value })} placeholder="Opsional" />
                </div>
              )}
              {kind === "receipt" && (
                <>
                  <div>
                    <label className="label">Untuk invoice</label>
                    <input className="input" value={extra.for_invoice} onChange={(e) => setExtra({ ...extra, for_invoice: e.target.value })} placeholder="INV-2026-0001" />
                  </div>
                  <div>
                    <label className="label">Cara pembayaran</label>
                    <select className="select" value={extra.method} onChange={(e) => setExtra({ ...extra, method: e.target.value })}>
                      {["Transfer Bank", "Tunai", "QRIS", "Cek / Giro", "E-Wallet"].map((m) => (<option key={m}>{m}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Rekening / sumber dana</label>
                    <input className="input" value={extra.account} onChange={(e) => setExtra({ ...extra, account: e.target.value })} placeholder="Bank BCA 1234567890" />
                  </div>
                </>
              )}
              {kind === "nota" && (
                <div>
                  <label className="label">Tunai diterima (opsional)</label>
                  <input type="number" className="input" value={extra.tunai} onChange={(e) => setExtra({ ...extra, tunai: e.target.value })} placeholder="0" />
                </div>
              )}
              {kind === "delivery" && (
                <>
                  <div>
                    <label className="label">Tanggal kirim</label>
                    <input type="date" className="input" value={extra.tgl_kirim} onChange={(e) => setExtra({ ...extra, tgl_kirim: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Pengirim / ekspedisi</label>
                    <input className="input" value={extra.pengirim} onChange={(e) => setExtra({ ...extra, pengirim: e.target.value })} placeholder="Nama kurir / ekspedisi" />
                  </div>
                  <div>
                    <label className="label">Kendaraan</label>
                    <input className="input" value={extra.kendaraan} onChange={(e) => setExtra({ ...extra, kendaraan: e.target.value })} placeholder="Nomor polisi / jenis" />
                  </div>
                  <div className="col-span-2">
                    <label className="label">Alamat kirim (kosongkan = alamat kontak)</label>
                    <textarea className="textarea" rows={2} value={extra.alamat_kirim} onChange={(e) => setExtra({ ...extra, alamat_kirim: e.target.value })} />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Format penawaran Nataru */}
          {nataruDidukung && (
            <div className="card mb-4 p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Format penawaran</h3>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[
                  { on: false, judul: "Penawaran standar", ket: "Tabel item + harga satuan" },
                  { on: true, judul: "Nataru 3 in 1", ket: "Surat baku + lampiran bukti" },
                ].map((opt) => (
                  <button
                    key={String(opt.on)}
                    type="button"
                    onClick={() => {
                      setFormatNataru(opt.on);
                      if (opt.on) setLampiranOn(true);
                    }}
                    className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                      formatNataru === opt.on
                        ? "border-[#7d5c22] bg-[#f7f0dd] text-[#7d5c22]"
                        : "border-[#1f2a44]/10 bg-white text-[#5b6478] hover:border-[#1f2a44]/25"
                    }`}
                  >
                    <span className="block text-xs font-extrabold text-[#1f2a44]">{opt.judul}</span>
                    <span className="mt-0.5 block text-[10px] font-medium leading-tight">{opt.ket}</span>
                  </button>
                ))}
              </div>

              {formatNataru && (
                <div className="mt-3 space-y-2.5">
                  <div className="rounded-lg border border-[#b08736]/40 bg-[#fbf8f1] px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7d5c22]">Nomor surat otomatis</p>
                    <p className="text-sm font-extrabold tabular-nums text-[#14120f]">{nomorNataru}</p>
                    <p className="text-[10px] leading-snug text-[#5b6478]">
                      Diambil dari nomor dokumen {doc.doc_no || "(otomatis saat disimpan)"} — urut, kode penerbit, bulan, dan tahun
                      mengikuti tanggal penawaran.
                    </p>
                  </div>
                  <div>
                    <label className="label">Tujuan penawaran (dari pelanggan terpilih)</label>
                    <div className="rounded-lg border border-[#1f2a44]/10 bg-white px-3 py-2 text-xs font-bold text-[#1f2a44]">
                      {tujuanNataru}
                      {contact?.address || contact?.city ? (
                        <span className="mt-0.5 block text-[10px] font-medium text-[#5b6478]">
                          {Array.from(new Set([(contact?.address || "").trim(), (contact?.city || "").trim()].filter(Boolean))).join(", ")} · Di tempat
                        </span>
                      ) : (
                        <span className="mt-0.5 block text-[10px] font-medium text-[#5b6478]">Pilih pelanggan pada kartu Informasi {meta.title}.</span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label">Harga paket (Rp)</label>
                      <input type="number" className="input" value={nataruHarga} onChange={(e) => setNataruHarga(Number(e.target.value) || 0)} />
                      <p className="mt-1 text-[10px] leading-snug text-[#5b6478]">Baku Rp{NATARU_HARGA_BAKU.toLocaleString("id-ID")} all in.</p>
                    </div>
                    <div>
                      <label className="label">Kontak</label>
                      <input className="input" value={nataruKontak} onChange={(e) => setNataruKontak(e.target.value)} placeholder={brandObj.phone || "0819-4993-5400"} />
                    </div>
                    <div className="col-span-2">
                      <label className="label">Email</label>
                      <input className="input" value={nataruEmail} onChange={(e) => setNataruEmail(e.target.value)} placeholder={brandObj.email || "redaksi@swarabestari.id"} />
                    </div>
                  </div>
                  <p className="rounded-lg bg-[#faf7f0] px-3 py-2 text-[10px] leading-snug text-[#5b6478]">
                    Naskah penawaran (jenis iklan, durasi, harga, bonus) memakai <span className="font-bold text-[#1f2a44]">template baku</span> dan tidak
                    diubah. Pratinjau menampilkan surat, lampiran bukti tayang, lalu tangkapan layar seluruh slot iklan.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Item */}
          <div className="card mb-4 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Item {kind === "delivery" ? "barang" : ""}</h3>
              <button type="button" onClick={addItem} className="btn btn-outline btn-sm"><Plus className="h-3.5 w-3.5" /> Tambah item</button>
            </div>
            <div className="space-y-3">
              {items.map((it, i) => (
                <div key={i} className="rounded-xl border border-[#1f2a44]/10 bg-white p-3">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <label className="label">Deskripsi</label>
                      <input className="input" value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} placeholder="Nama barang / jasa" />
                    </div>
                    <button type="button" onClick={() => removeItem(i)} className="mt-5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-rose-500 hover:bg-rose-50" title="Hapus item">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {products.length > 0 && kind !== "delivery" && (
                    <select className="select mt-1.5 !py-1.5 text-xs" value="" onChange={(e) => pickProduct(i, e.target.value)}>
                      <option value="">▾ Pilih dari daftar produk/layanan…</option>
                      {products.map((p) => (<option key={p.id} value={p.id}>{p.name} — {formatRp(p.price)}</option>))}
                    </select>
                  )}
                  {(brandSlots.length > 0 || brandPackages.length > 0) && (
                    <select className="select mt-1.5 !py-1.5 text-xs" value="" onChange={(e) => pickCatalog(i, e.target.value)}>
                      <option value="">▾ Pilih slot iklan / paket kemitraan {brandObj.name}…</option>
                      {brandSlots.length > 0 && (
                        <optgroup label="Slot iklan">
                          {brandSlots.map((sl) => (
                            <option key={`slot-${sl.id}`} value={`slot:${sl.id}`}>
                              {sl.name} ({sl.size || sl.placement}) — {sl.rate > 0 ? `${formatRp(sl.rate)} ${sl.unit}` : "hubungi tim iklan"}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {brandPackages.length > 0 && (
                        <optgroup label="Paket kemitraan">
                          {brandPackages.map((pk) => (
                            <option key={`pkg-${pk.id}`} value={`pkg:${pk.id}`}>{pk.name} — {pk.tier} · {formatRp(pk.price)} {pk.period}</option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  )}
                  <div className="mt-2 grid grid-cols-5 gap-2">
                    <div>
                      <label className="label">Qty</label>
                      <input type="number" className="input !px-2" value={it.qty} onChange={(e) => setItem(i, { qty: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className="label">Satuan</label>
                      <input className="input !px-2" value={it.unit} onChange={(e) => setItem(i, { unit: e.target.value })} />
                    </div>
                    <div className="col-span-3">
                      <label className="label">Harga satuan</label>
                      <input type="number" className="input !px-2" value={it.price} onChange={(e) => setItem(i, { price: Number(e.target.value) })} />
                    </div>
                    {kind !== "delivery" && (
                      <>
                        <div className="col-span-2">
                          <label className="label">Diskon (Rp)</label>
                          <input type="number" className="input !px-2" value={it.discount} onChange={(e) => setItem(i, { discount: Number(e.target.value) })} />
                        </div>
                        <div className="col-span-1">
                          <label className="label">PPN%</label>
                          <input type="number" className="input !px-1.5" value={it.tax_rate} onChange={(e) => setItem(i, { tax_rate: Number(e.target.value) })} />
                        </div>
                        <div className="col-span-2">
                          <label className="label">Akun pendapatan/beban</label>
                          <select className="select !px-1.5 text-xs" value={it.account_code || "41100"} onChange={(e) => setItem(i, { account_code: e.target.value })}>
                            {accounts.filter((a) => kind === "bill" ? (a.type === "beban" || a.code === "11300") : a.type === "pendapatan").map((a) => (
                              <option key={a.code} value={a.code}>{a.code} · {a.name}</option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Ringkasan total */}
            <div className="mt-4 space-y-1.5 rounded-xl bg-[#faf7f0] p-3.5 text-sm">
              <div className="flex justify-between text-[#5b6478]"><span>Subtotal</span><span className="tabular-nums font-semibold">{formatRp(totals.sub)}</span></div>
              {totals.disc > 0 && <div className="flex justify-between text-[#5b6478]"><span>Diskon</span><span className="tabular-nums font-semibold">− {formatRp(totals.disc)}</span></div>}
              {totals.tax > 0 && <div className="flex justify-between text-[#5b6478]"><span>PPN</span><span className="tabular-nums font-semibold">{formatRp(totals.tax)}</span></div>}
              <div className="flex justify-between border-t border-[#1f2a44]/10 pt-1.5 text-base font-extrabold text-[#1f2a44]"><span>Total</span><span className="tabular-nums">{formatRp(totals.total)}</span></div>
              <p className="text-[11px] italic text-[#5b6478]">{terbilang(totals.total)}</p>
            </div>
          </div>

          {/* Catatan & syarat */}
          <div className="card mb-4 p-4">
            <div className="grid gap-3">
              <div>
                <label className="label">Catatan (tampil di dokumen)</label>
                <textarea className="textarea" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              {kind !== "delivery" && kind !== "receipt" && (
                <div>
                  <label className="label">Syarat &amp; Ketentuan</label>
                  <textarea className="textarea" rows={3} value={terms} onChange={(e) => setTerms(e.target.value)} />
                </div>
              )}
            </div>
          </div>

          {/* Lampiran bukti tayang iklan */}
          {supportsLampiran && (
            <div className="card mb-4 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Lampiran bukti tayang iklan</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5b6478]">
                    Halaman A4 tambahan: tangkapan layar ukuran mobile <span className="font-bold text-[#1f2a44]">atas nama mitra yang dituju</span>,
                    plus daftar seluruh {jumlahSlot} slot iklan {brandObj.name}.
                  </p>
                </div>
                <label className="flex shrink-0 items-center gap-2 text-xs font-bold text-[#1f2a44]">
                  <input type="checkbox" className="h-4 w-4 accent-[#a63d28]" checked={lampiranOn} onChange={(e) => setLampiranOn(e.target.checked)} />
                  Sertakan
                </label>
              </div>

              <div className={`mt-3 space-y-3 ${lampiranOn ? "" : "pointer-events-none opacity-40"}`}>
                <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <label className="label">Atas nama mitra / pelanggan</label>
                    <input
                      className="input"
                      value={lampiranMitra}
                      onChange={(e) => setLampiranMitra(e.target.value)}
                      placeholder={contact?.name || "Nama mitra pada invoice"}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setLampiranSel(null)}
                    className={`btn btn-sm ${lampiranOtomatis ? "btn-brand" : "btn-outline"}`}
                    title="Pilih tangkapan layar sesuai nama mitra dan item tagihan"
                  >
                    Pilih otomatis
                  </button>
                </div>
                <p className="text-[10px] leading-relaxed text-[#5b6478]">
                  Dipakai: <span className="font-bold text-[#1f2a44]">{mitraLampiran || "belum diisi"}</span>
                  {lampiranOtomatis ? " · dipilih otomatis" : " · dipilih manual"}
                  {slotTagihan.length > 0 && (
                    <> · slot dari item tagihan: <span className="font-semibold">{slotTagihan.map((s) => s.replace(/_/g, " ")).join(", ")}</span></>
                  )}
                  {slotMitra.length > 0 && <> · slot milik mitra: <span className="font-semibold">{slotMitra.map((s) => s.replace(/_/g, " ")).join(", ")}</span></>}
                </p>

                <div className="grid gap-2 sm:grid-cols-2">
                  {fotoTersedia.map((item) => {
                    const on = lampiranList.some((f) => f.src === item.src);
                    return (
                      <label
                        key={item.src}
                        className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 ${on ? "border-[#a63d28]/40 bg-[#faf7f0]" : "border-[#1f2a44]/10"}`}
                      >
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[#a63d28]" checked={on} onChange={() => toggleLampiran(item.src)} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.src}
                          alt={`Pratinjau tangkapan layar ${item.posisi}`}
                          className={`h-[68px] w-[32px] shrink-0 rounded border border-[#1f2a44]/15 bg-white object-cover object-top ${on ? "" : "grayscale"}`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-bold leading-tight text-[#1f2a44]">{item.posisi}</span>
                          <span className="mt-0.5 block text-[10px] text-[#5b6478]">{item.slot} · {item.ukuran}</span>
                          <span className="mt-0.5 block text-[10px] font-semibold text-[#a63d28]">Materi: {item.mitra}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>

                {fotoTersedia.length === 0 && (
                  <p className="rounded-lg bg-[#faf7f0] p-3 text-[11px] text-[#5b6478]">Belum ada tangkapan layar untuk brand ini.</p>
                )}

                <div className="rounded-lg bg-[#faf7f0] p-2 text-[10px] leading-relaxed text-[#5b6478]">
                  <p className="font-bold text-[#1f2a44]">Daftar {jumlahSlot} slot yang dicetak di lampiran</p>
                  <p className="mt-1 grid gap-x-3 gap-y-0.5 sm:grid-cols-2">
                    {slotList(brand).map((sl) => (
                      <span key={sl.slot} className={slotMitra.includes(sl.slot) ? "font-bold text-[#a63d28]" : ""}>
                        {sl.slot.replace(/_/g, " ")} · {sl.ukuran} · {labelTarif(sl.tarif)}
                      </span>
                    ))}
                  </p>
                </div>
              </div>
              <p className="mt-2 text-[10px] italic text-[#5b6478]">
                Simpan dokumen agar pilihan tersimpan. Nama mitra menentukan tangkapan layar yang dipakai; slot tanpa bukti tetap terdaftar di tabel lampiran.
              </p>
            </div>
          )}

          {/* Riwayat pembayaran */}
          {payments.length > 0 && (
            <div className="card mb-4 p-4">
              <h3 className="mb-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#5b6478]">Riwayat pembayaran</h3>
              <div className="space-y-2">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 rounded-lg bg-[#faf7f0] px-3 py-2 text-xs">
                    <div>
                      <p className="font-bold text-[#1f2a44]">{formatRp(p.amount)} · {p.method}</p>
                      <p className="text-[#5b6478]">{formatDateShort(p.pay_date)} · akun {p.account_code} {p.reference ? `· ${p.reference}` : ""}</p>
                    </div>
                    <button type="button" onClick={() => startTransition(async () => { await unwrap(deletePayment(p.id)); router.refresh(); })} className="text-rose-500 hover:text-rose-700" title="Hapus pembayaran">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button type="button" onClick={() => save()} disabled={pending} className="btn btn-brand flex-1"><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan dokumen"}</button>
            <button type="button" onClick={() => setTab("preview")} className="btn btn-outline lg:hidden"><Eye className="h-4 w-4" /> Pratinjau</button>
          </div>
        </div>

        {/* ── PANEL PRATINJAU ──────────────────────────── */}
        <div className={`print-area bg-[#e9e3d6] p-3 lg:p-6 ${tab === "edit" ? "hidden lg:block print:block" : ""}`}>
          <div className="no-print mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5b6478]">
              Pratinjau dokumen · A4 · <span className="text-[#a63d28]">{brandObj.name}</span>
            </p>
            <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm hidden lg:inline-flex"><Printer className="h-3.5 w-3.5" /> Cetak / Simpan PDF</button>
          </div>
          <div className="sheet-zoom mx-auto w-fit">
            {showNataru ? (
              <NataruLetterSheet
                brand={brandObj}
                company={company}
                contact={contact}
                nomor={nomorNataru}
                docNo={doc.doc_no}
                docDate={docDate}
                harga={nataruHarga}
                kontak={nataruKontak}
                email={nataruEmail}
                lampiran={lampiranPages.length + 1}
              />
            ) : kind === "receipt" ? (
              <ReceiptSheet brand={brandObj} company={company} doc={previewDoc} contact={contact} />
            ) : kind === "nota" ? (
              <NotaSheet brand={brandObj} company={company} doc={previewDoc} contact={contact} />
            ) : kind === "delivery" ? (
              <DeliverySheet brand={brandObj} company={company} doc={{ ...previewDoc, ref_no: refNo || String(doc.meta_parsed?.source_doc ?? "") }} contact={contact} />
            ) : (
              <InvoiceSheet
                brand={brandObj}
                company={company}
                doc={previewDoc}
                contact={contact}
                title={kind === "quote" ? "Penawaran Harga" : kind === "po" ? "Pesanan Pembelian" : kind === "bill" ? "Faktur Pembelian" : "Invoice"}
                subtitle={kind === "quote" ? "Quotation / Surat Penawaran" : kind === "po" ? "Purchase Order" : meta.subtitle}
                dueLabel={kind === "quote" || kind === "po" ? "Berlaku s.d." : "Jatuh tempo"}
              />
            )}
            {showLampiran &&
              lampiranPages.map((pageItems, idx) => (
                <div key={`lampiran-${idx}`} className="mt-6 print:mt-0">
                  <LampiranSheet
                    brand={brandObj}
                    company={company}
                    docNo={previewDoc.doc_no}
                    docDate={docDate}
                    mitra={mitraLampiran}
                    items={pageItems}
                    page={idx + 1}
                    pages={lampiranPages.length}
                    showTabel={idx === lampiranPages.length - 1}
                  />
                </div>
              ))}
            {showNataru && (
              <div className="mt-6 print:mt-0">
                <SlotCaptureSheet
                  brand={brandObj}
                  company={company}
                  nomor={nomorNataru}
                  docDate={docDate}
                  page={lampiranPages.length + 1}
                  pages={lampiranPages.length + 1}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dialog pembayaran */}
      {payOpen && (
        <div className="no-print fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setPayOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-extrabold text-[#1f2a44]">Catat Pembayaran</h3>
            <p className="mt-0.5 text-xs text-[#5b6478]">{doc.doc_no} · sisa tagihan {formatRp(outstanding)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="label">Tanggal bayar</label>
                <input type="date" className="input" value={payForm.pay_date} onChange={(e) => setPayForm({ ...payForm, pay_date: e.target.value })} />
              </div>
              <div>
                <label className="label">Jumlah</label>
                <input type="number" className="input" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">Metode</label>
                <select className="select" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                  {["Transfer Bank", "Tunai", "QRIS", "Cek / Giro", "E-Wallet"].map((m) => (<option key={m}>{m}</option>))}
                </select>
              </div>
              <div>
                <label className="label">Masuk ke akun</label>
                <select className="select" value={payForm.account_code} onChange={(e) => setPayForm({ ...payForm, account_code: e.target.value })}>
                  {accounts.filter((a) => a.is_cash).map((a) => (<option key={a.code} value={a.code}>{a.code} · {a.name}</option>))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Referensi</label>
                <input className="input" value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} placeholder="No. transaksi / berita transfer" />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setPayOpen(false)} className="btn btn-ghost">Batal</button>
              <button type="button" onClick={submitPayment} disabled={pending} className="btn btn-gold"><Banknote className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan pembayaran"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
