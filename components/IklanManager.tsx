"use client";

import { useState, useTransition } from "react";
import { unwrap } from "@/lib/actionResult";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X, Save, LayoutTemplate, Package as PackageIcon, Handshake, Newspaper, Sparkles, Images } from "lucide-react";
import type { AdSlotRow, PackageRow, AdDealRow, LedgerRow, Contact, PosterAdRow } from "@/lib/types";
import { formatRp, formatDateShort } from "@/lib/format";
import { brandLabel } from "@/lib/brands";
import { saveAdSlot, deleteAdSlot, savePackage, deletePackage, saveLedger, saveAdDeal, deleteAdDeal, savePosterAd, deletePosterAd } from "@/app/actions/admin";
import { isMomentPackage, type MomentDetail } from "@/lib/momentPackages";
import ContactPicker from "@/components/ContactPicker";
import { BATAS_POSTER, gambarPosterAman, tautanPosterAman } from "@/lib/posters";

type Tab = "slot" | "paket" | "momen" | "deal" | "media" | "poster";

const TABS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "slot", label: "Slot Iklan", icon: LayoutTemplate },
  { key: "paket", label: "Paket Kemitraan", icon: PackageIcon },
  { key: "momen", label: "Paket Momen", icon: Sparkles },
  { key: "deal", label: "Kerja Sama (Deal)", icon: Handshake },
  { key: "media", label: "Media & Sirkulasi", icon: Newspaper },
  { key: "poster", label: "Poster Carousel", icon: Images },
];

const DEAL_STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "badge-muted" },
  terkirim: { label: "Penawaran", cls: "badge-sky" },
  berjalan: { label: "Berjalan", cls: "badge-gold" },
  selesai: { label: "Selesai", cls: "badge-green" },
  batal: { label: "Batal", cls: "badge-rose" },
};

export default function IklanManager({
  initialTab,
  slots,
  packages,
  deals,
  ledgers,
  contacts,
  posters = [],
}: {
  initialTab: Tab;
  slots: AdSlotRow[];
  packages: PackageRow[];
  deals: AdDealRow[];
  ledgers: LedgerRow[];
  contacts: Contact[];
  posters?: PosterAdRow[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [brandTab, setBrandTab] = useState<"bestari-kids" | "swara-bestari">("bestari-kids");
  const [error, setError] = useState("");

  const [slotModal, setSlotModal] = useState<Partial<AdSlotRow> | null>(null);
  const [pkgModal, setPkgModal] = useState<(Partial<PackageRow> & { itemsText?: string; detail?: MomentDetail }) | null>(null);
  const [dealModal, setDealModal] = useState<(Partial<AdDealRow> & { slotArr?: number[] }) | null>(null);
  const [ledgerModal, setLedgerModal] = useState<Partial<LedgerRow> | null>(null);
  const [posterModal, setPosterModal] = useState<Partial<PosterAdRow> | null>(null);

  const momenDetailOrUndef = (p: PackageRow): MomentDetail | undefined => {
    if (!isMomentPackage(p)) return undefined;
    return { heading: p.name, subheading: "", jenis: [""], durasi: [""], harga: formatRp(p.price), bonus: [""] };
  };
  const parseDetail = (p: PackageRow): MomentDetail | null => {
    if (typeof p.moment_detail === "string" && p.moment_detail) {
      try { return JSON.parse(p.moment_detail) as MomentDetail; } catch { return null; }
    }
    return null;
  };
  const momentPkgsOf = (b: string) => packages.filter((p) => p.brand === b && (isMomentPackage(p) || Boolean(p.moment_detail))).sort((a, b2) => a.sort - b2.sort || a.id - b2.id);

  const run = (fn: () => Promise<void>) => {
    setError("");
    startTransition(async () => {
      try { await fn(); router.refresh(); } catch (e) { setError(e instanceof Error ? e.message : "Terjadi kesalahan."); }
    });
  };

  const switchTab = (t: Tab) => { setTab(t); router.replace(`/iklan?tab=${t}`, { scroll: false }); };

  const bSlots = slots.filter((s) => s.brand === brandTab).sort((a, b) => a.sort - b.sort);
  const bPkgs = packages.filter((p) => p.brand === brandTab).sort((a, b) => a.sort - b.sort);
  const bDeals = deals.filter((d) => d.brand === brandTab);
  const bLedgers = ledgers.filter((l) => l.brand === brandTab);
  const bPosters = posters.filter((p) => p.brand === brandTab).sort((a, b) => a.sort - b.sort || a.id - b.id);
  const contactsArr = contacts;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap rounded-xl bg-[#1f2a44]/8 p-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.key} type="button" onClick={() => switchTab(t.key)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${tab === t.key ? "bg-white text-[#1f2a44] shadow-sm" : "text-[#5b6478] hover:text-[#1f2a44]"}`}>
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex rounded-xl bg-[#1f2a44]/8 p-1">
          {(["bestari-kids", "swara-bestari"] as const).map((b) => (
            <button key={b} type="button" onClick={() => setBrandTab(b)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${brandTab === b ? (b === "bestari-kids" ? "bg-[#a63d28] text-white shadow-sm" : "bg-[#7d5c22] text-white shadow-sm") : "text-[#5b6478] hover:text-[#1f2a44]"}`}>
              {brandLabel(b)}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{error}</div>}

      {/* ── TAB SLOT IKLAN ─────────────────────────────── */}
      {tab === "slot" && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#1f2a44]/8 px-4 py-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#1f2a44]">Slot Iklan {brandLabel(brandTab)}</h3>
              <p className="text-[11px] text-[#5b6478]">{bSlots.length} slot · ditampilkan pada peta penempatan di proposal penawaran</p>
            </div>
            <button type="button" onClick={() => setSlotModal({ brand: brandTab, active: 1, unit: "/ bulan", sort: bSlots.length + 1, width: 300, height: 250 })} className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Tambah Slot</button>
          </div>
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Kode</th><th>Nama Slot</th><th>Penempatan</th><th>Ukuran</th><th className="num">Tarif</th><th className="num">Urutan</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {bSlots.map((s) => (
                  <tr key={s.id}>
                    <td><span className="rounded bg-[#1f2a44]/8 px-2 py-0.5 font-mono text-[11px] font-bold text-[#1f2a44]">{s.code}</span></td>
                    <td className="max-w-[220px]"><p className="truncate font-bold text-[#1f2a44]">{s.name}</p><p className="truncate text-[11px] text-[#5f6a7d]">{s.note}</p></td>
                    <td className="max-w-[200px] truncate text-xs text-[#5b6478]">{s.placement}</td>
                    <td className="whitespace-nowrap text-xs font-semibold">{s.size || `${s.width}×${s.height}`}</td>
                    <td className="num font-bold">{s.rate > 0 ? <>{formatRp(s.rate)} <span className="text-[10px] font-normal text-[#5f6a7d]">{s.unit}</span></> : <span className="text-[11px] font-semibold italic text-[#5b6478]">Hubungi tim iklan</span>}</td>
                    <td className="num text-xs">{s.sort}</td>
                    <td><span className={`badge ${s.active ? "badge-green" : "badge-muted"}`}>{s.active ? "Aktif" : "Nonaktif"}</span></td>
                    <td>
                      <div className="flex justify-end gap-0.5">
                        <button type="button" onClick={() => setSlotModal(s)} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => { if (window.confirm(`Hapus slot ${s.name}?`)) run(async () => { await unwrap(deleteAdSlot(s.id)); }); }} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB PAKET ─────────────────────────────────── */}
      {tab === "paket" && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#1f2a44]/8 px-4 py-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#1f2a44]">Paket Kemitraan {brandLabel(brandTab)}</h3>
              <p className="text-[11px] text-[#5b6478]">Paket tampil di halaman 4 proposal dan dapat dipilih per proposal</p>
            </div>
            <button type="button" onClick={() => setPkgModal({ brand: brandTab, active: 1, period: "/ bulan", featured: 0, sort: bPkgs.length + 1, itemsText: "" })} className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Tambah Paket</button>
          </div>
          <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
            {bPkgs.map((p) => {
              let items: string[] = [];
              try { items = JSON.parse(p.items || "[]"); } catch { items = []; }
              return (
                <div key={p.id} className="relative flex flex-col rounded-2xl border-2 border-[#1f2a44]/10 bg-white p-4">
                  {p.featured ? <span className="absolute -top-2 right-3 rounded-full bg-[#e3a72f] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1f2a44]">★ Unggulan</span> : null}
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a63d28]">{p.tier}</p>
                  <p className="mt-1 text-lg font-extrabold text-[#1f2a44]">{isMomentPackage(p) ? <span className="mr-1 rounded bg-[#a63d28]/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[#a63d28]">Momen</span> : null}{p.name}</p>
                  <p className="mt-0.5 text-xl font-extrabold text-[#a63d28]">{formatRp(p.price)} <span className="text-xs font-medium text-[#5b6478]">{p.period}</span></p>
                  <p className="mt-1 text-xs italic text-[#5b6478]">{p.description}</p>
                  <ul className="mt-2 flex-1 space-y-0.5 text-xs text-[#3d3830]">
                    {items.map((it) => (<li key={it}>✦ {it}</li>))}
                  </ul>
                  <div className="mt-3 flex items-center gap-1.5">
                    <button type="button" onClick={() => { const d = parseDetail(p); setPkgModal({ ...p, itemsText: items.join("\n"), detail: d ?? momenDetailOrUndef(p) }); }} className="btn btn-outline btn-sm"><Pencil className="h-3.5 w-3.5" /> Ubah</button>
                    <button type="button" onClick={() => { if (window.confirm(`Hapus paket ${p.name}?`)) run(async () => { await unwrap(deletePackage(p.id)); }); }} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                    {!p.active && <span className="badge badge-muted ml-auto">Nonaktif</span>}
                  </div>
                </div>
              );
            })}
            {bPkgs.length === 0 && <p className="col-span-full py-6 text-center text-sm italic text-[#5f6a7d]">Belum ada paket untuk brand ini.</p>}
          </div>
        </div>
      )}

      {/* ── TAB PAKET MOMEN ──────────────────────────── */}
      {tab === "momen" && (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#1f2a44]/8 px-4 py-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#1f2a44]">Paket Momen &amp; Musiman — {brandLabel(brandTab)}</h3>
                <p className="text-[11px] text-[#5b6478]">Paket bertema momen (Nataru, Ramadan–Idul Fitri, HUT RI, Hari Anak, Hari Guru, wisuda) dengan format baku A–D: jenis iklan, durasi, harga, bonus.</p>
              </div>
              <button type="button" onClick={() => setPkgModal({ brand: brandTab, active: 1, period: "/ paket", featured: 0, sort: 20, itemsText: "", tier: "Paket Momen", detail: { heading: "", subheading: "", jenis: [""], durasi: [""], harga: "", bonus: [""] } })} className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Tambah Paket Momen</button>
            </div>
            <div className="grid gap-4 p-4 md:grid-cols-2">
              {momentPkgsOf(brandTab).map((p) => {
                const d = parseDetail(p);
                let items: string[] = [];
                try { items = JSON.parse(p.items || "[]"); } catch { items = []; }
                return (
                  <div key={p.id} className="relative flex flex-col rounded-2xl border-2 border-[#b08736]/30 bg-white p-4">
                    {!p.active && <span className="absolute -top-2 right-3 rounded-full bg-slate-200 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-600">Nonaktif</span>}
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a63d28]">{p.tier || "Paket Momen"}</p>
                    <p className="mt-1 text-lg font-extrabold text-[#1f2a44]">{d?.heading || p.name}</p>
                    {d?.subheading && <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#7d5c22]">{d.subheading}</p>}
                    <p className="mt-0.5 text-xl font-extrabold text-[#a63d28]">{formatRp(p.price)} <span className="text-xs font-medium text-[#5b6478]">{p.period}</span></p>
                    <p className="mt-1 text-xs italic text-[#5b6478]">{p.description}</p>
                    {d ? (
                      <div className="mt-2 space-y-1.5 text-[11px] leading-snug text-[#3d3830]">
                        <p><b className="text-[#a63d28]">A.</b> {d.jenis.filter(Boolean).length} jenis iklan: {d.jenis.filter(Boolean).join("; ")}</p>
                        <p><b className="text-[#a63d28]">B.</b> {d.durasi.filter(Boolean).join(" ")}</p>
                        <p><b className="text-[#a63d28]">C.</b> {d.harga || formatRp(p.price)}</p>
                        <p><b className="text-[#a63d28]">D.</b> {d.bonus.filter(Boolean).length} bonus: {d.bonus.filter(Boolean).join("; ")}</p>
                      </div>
                    ) : (
                      <ul className="mt-2 flex-1 space-y-0.5 text-xs text-[#3d3830]">{items.map((it) => (<li key={it}>✦ {it}</li>))}</ul>
                    )}
                    <div className="mt-3 flex items-center gap-1.5">
                      <button type="button" onClick={() => setPkgModal({ ...p, itemsText: items.join("\n"), detail: d ?? { heading: p.name, subheading: "", jenis: [""], durasi: [""], harga: formatRp(p.price), bonus: [""] } })} className="btn btn-outline btn-sm"><Pencil className="h-3.5 w-3.5" /> Ubah</button>
                      <button type="button" onClick={() => { if (window.confirm(`Hapus paket momen ${p.name}?`)) run(async () => { await deletePackage(p.id); }); }} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                );
              })}
              {momentPkgsOf(brandTab).length === 0 && <p className="col-span-full py-6 text-center text-sm italic text-[#5f6a7d]">Belum ada paket momen untuk brand ini.</p>}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB DEAL ──────────────────────────────────── */}
      {tab === "deal" && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#1f2a44]/8 px-4 py-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#1f2a44]">Kerja Sama Iklan {brandLabel(brandTab)}</h3>
              <p className="text-[11px] text-[#5b6478]">Pipeline penawaran → berjalan → selesai untuk tiap mitra</p>
            </div>
            <button type="button" onClick={() => setDealModal({ brand: brandTab, status: "draft", start_date: new Date().toISOString().slice(0, 10), end_date: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), slotArr: [], value: 0 })} className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Catat Kerja Sama</button>
          </div>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>No. Deal</th><th>Mitra</th><th>Judul Kampanye</th><th>Periode</th><th className="num">Nilai</th><th>Status</th><th /></tr></thead>
              <tbody>
                {bDeals.map((d) => (
                  <tr key={d.id}>
                    <td className="font-mono text-[11px] font-bold text-[#a63d28]">{d.deal_no}</td>
                    <td className="max-w-[160px] truncate text-sm font-semibold">{d.contact_name || "—"}</td>
                    <td className="max-w-[220px] truncate text-xs text-[#5b6478]">{d.title || "—"}</td>
                    <td className="whitespace-nowrap text-xs">{formatDateShort(d.start_date)} – {formatDateShort(d.end_date)}</td>
                    <td className="num font-bold">{formatRp(d.value)}</td>
                    <td><span className={`badge ${DEAL_STATUS[d.status]?.cls ?? "badge-muted"}`}>{DEAL_STATUS[d.status]?.label ?? d.status}</span></td>
                    <td>
                      <div className="flex justify-end gap-0.5">
                        <button type="button" onClick={() => { let arr: number[] = []; try { arr = JSON.parse(d.slot_ids || "[]"); } catch {} setDealModal({ ...d, slotArr: arr }); }} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => { if (window.confirm("Hapus catatan kerja sama ini?")) run(async () => { await unwrap(deleteAdDeal(d.id)); }); }} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {bDeals.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-sm italic text-[#5f6a7d]">Belum ada kerja sama tercatat untuk brand ini.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB POSTER CAROUSEL ───────────────────────── */}
      {tab === "poster" && (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[#1f2a44]/8 px-4 py-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#1f2a44]">Poster Carousel {brandLabel(brandTab)}</h3>
                <p className="text-[11px] text-[#5b6478]">
                  Carousel iklan poster di beranda situs, setelah bagian Kronik · rekomendasi 928 × 1009 px (rasio ±0,92:1, gambar tampil utuh) · maksimal {BATAS_POSTER} poster, {bPosters.length} terdaftar.
                </p>
              </div>
              <button type="button" onClick={() => setPosterModal({ brand: brandTab, active: 1, sort: bPosters.length + 1 })} className="btn btn-brand btn-sm" disabled={bPosters.length >= BATAS_POSTER}><Plus className="h-4 w-4" /> Tambah Poster</button>
            </div>
            <div className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
              {bPosters.map((p) => (
                <div key={p.id} className="relative flex flex-col overflow-hidden rounded-2xl border-2 border-[#1f2a44]/10 bg-white">
                  <div className="flex h-40 shrink-0 items-center justify-center overflow-hidden bg-[#faf7f0] p-3">
                    {p.image ? <PosterImg src={p.image} alt={p.name || "Poster"} /> : <span className="text-xs italic text-[#5f6a7d]">Belum ada gambar</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#1f2a44]">{p.name || "(tanpa nama)"}</p>
                      <span className={`badge shrink-0 ${p.active ? "badge-green" : "badge-muted"}`}>{p.active ? "Tayang" : "Nonaktif"}</span>
                    </div>
                    {p.href ? (
                      <p className="mt-1 truncate text-[11px] text-[#5b6478]" title={p.href}>{p.href}</p>
                    ) : (
                      <p className="mt-1 text-[11px] italic text-[#5f6a7d]">Tanpa tautan</p>
                    )}
                    <p className="mt-1 break-all font-mono text-[10px] text-[#5f6a7d]">{p.image}</p>
                    <div className="mt-3 flex items-center gap-1.5">
                      <button type="button" onClick={() => setPosterModal(p)} className="btn btn-outline btn-sm"><Pencil className="h-3.5 w-3.5" /> Ubah</button>
                      <button type="button" onClick={() => { if (window.confirm(`Hapus poster ${p.name || "(tanpa nama)"}?`)) run(async () => { await unwrap(deletePosterAd(p.id)); }); }} className="btn btn-ghost btn-sm text-rose-600 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                      <span className="ml-auto text-[10px] font-bold text-[#5f6a7d]">Urutan {p.sort}</span>
                    </div>
                  </div>
                </div>
              ))}
              {bPosters.length === 0 && <p className="col-span-full py-6 text-center text-sm italic text-[#5f6a7d]">Belum ada poster untuk brand ini.</p>}
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-[#5f6a7d]">
            Catatan: alamat gambar memakai path lokal <span className="font-mono">/img/…</span> (huruf kecil, angka, titik, tanda hubung) atau URL https, dan tautan tujuan http/https.
            Poster aktif wajib memiliki nama dan gambar. Perubahan di sini tersimpan di basis data adm-bestari; untuk tayang di situs SWARA-BESTARI, samakan entri di panel admin situs (carousel poster menulis <span className="font-mono">ads.json</span> repositori situs).
          </p>
        </div>
      )}

      {/* ── TAB MEDIA ─────────────────────────────────── */}
      {tab === "media" && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#1f2a44]/8 px-4 py-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#1f2a44]">Media & Sirkulasi — {brandLabel(brandTab)}</h3>
              <p className="text-[11px] text-[#5b6478]">Data ini mengisi halaman profil media pada proposal penawaran</p>
            </div>
            <button type="button" onClick={() => setLedgerModal({ brand: brandTab, active: 1, frequency: "Bulanan", circulation: 0, readers: 0 })} className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Tambah Media</button>
          </div>
          <div className="grid gap-4 p-4 md:grid-cols-2">
            {bLedgers.map((l) => (
              <div key={l.id} className="rounded-2xl border border-[#1f2a44]/10 bg-white p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-base font-extrabold text-[#1f2a44]">{l.name}</p>
                    <p className="text-[11px] text-[#5b6478]">Penerbit: {l.publisher || "—"} · {l.frequency}</p>
                  </div>
                  <div className="flex gap-0.5">
                    <button type="button" onClick={() => setLedgerModal(l)} className="btn btn-ghost btn-sm"><Pencil className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#faf7f0] px-3 py-2"><p className="text-[10px] font-bold uppercase tracking-wider text-[#5f6a7d]">Sirkulasi</p><p className="text-sm font-extrabold text-[#1f2a44]">{l.circulation.toLocaleString("id-ID")}</p></div>
                  <div className="rounded-xl bg-[#faf7f0] px-3 py-2"><p className="text-[10px] font-bold uppercase tracking-wider text-[#5f6a7d]">Pembaca / bulan</p><p className="text-sm font-extrabold text-[#1f2a44]">{l.readers.toLocaleString("id-ID")}</p></div>
                </div>
                {l.audience_note && <p className="mt-3 text-xs leading-relaxed text-[#5b6478]">{l.audience_note}</p>}
              </div>
            ))}
            {bLedgers.length === 0 && <p className="col-span-full py-6 text-center text-sm italic text-[#5f6a7d]">Belum ada data media untuk brand ini.</p>}
          </div>
        </div>
      )}

      {/* ═══ MODAL SLOT ═══ */}
      {slotModal && (
        <Modal title={slotModal.id ? "Ubah Slot Iklan" : "Tambah Slot Iklan"} onClose={() => setSlotModal(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(async () => { await unwrap(saveAdSlot({ id: slotModal.id, brand: slotModal.brand || brandTab, code: slotModal.code || "", name: slotModal.name || "", placement: slotModal.placement || "", size: slotModal.size || "", width: Number(slotModal.width) || 0, height: Number(slotModal.height) || 0, rate: Number(slotModal.rate) || 0, unit: slotModal.unit || "/ bulan", active: Boolean(slotModal.active), note: slotModal.note || "", sort: Number(slotModal.sort) || 0 })); setSlotModal(null); }); }}>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Kode slot</label><input className="input" value={slotModal.code || ""} onChange={(e) => setSlotModal({ ...slotModal, code: e.target.value })} placeholder="mis. billboard" required /></div>
              <div><label className="label">Urutan tampil</label><input type="number" className="input" value={slotModal.sort ?? 0} onChange={(e) => setSlotModal({ ...slotModal, sort: Number(e.target.value) })} /></div>
              <div className="col-span-2"><label className="label">Nama slot</label><input className="input" value={slotModal.name || ""} onChange={(e) => setSlotModal({ ...slotModal, name: e.target.value })} required /></div>
              <div className="col-span-2"><label className="label">Penempatan</label><input className="input" value={slotModal.placement || ""} onChange={(e) => setSlotModal({ ...slotModal, placement: e.target.value })} placeholder="mis. Di bawah header utama halaman depan" /></div>
              <div><label className="label">Ukuran (teks)</label><input className="input" value={slotModal.size || ""} onChange={(e) => setSlotModal({ ...slotModal, size: e.target.value })} placeholder="970 × 250 px" /></div>
              <div><label className="label">Satuan</label><input className="input" value={slotModal.unit || "/ bulan"} onChange={(e) => setSlotModal({ ...slotModal, unit: e.target.value })} /></div>
              <div><label className="label">Lebar (px)</label><input type="number" className="input" value={slotModal.width ?? 0} onChange={(e) => setSlotModal({ ...slotModal, width: Number(e.target.value) })} /></div>
              <div><label className="label">Tinggi (px)</label><input type="number" className="input" value={slotModal.height ?? 0} onChange={(e) => setSlotModal({ ...slotModal, height: Number(e.target.value) })} /></div>
              <div className="col-span-2"><label className="label">Tarif (Rp)</label><input type="number" className="input" value={slotModal.rate ?? 0} onChange={(e) => setSlotModal({ ...slotModal, rate: Number(e.target.value) })} /></div>
              <div className="col-span-2"><label className="label">Catatan</label><textarea className="textarea" rows={2} value={slotModal.note || ""} onChange={(e) => setSlotModal({ ...slotModal, note: e.target.value })} /></div>
              <label className="col-span-2 flex items-center gap-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={Boolean(slotModal.active)} onChange={(e) => setSlotModal({ ...slotModal, active: e.target.checked ? 1 : 0 })} /> Slot aktif dan tampil di proposal</label>
            </div>
            <ModalActions pending={pending} onCancel={() => setSlotModal(null)} />
          </form>
        </Modal>
      )}

      {/* ═══ MODAL PAKET ═══ */}
      {pkgModal && (
        <Modal title={pkgModal.id ? "Ubah Paket" : "Tambah Paket"} onClose={() => setPkgModal(null)}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const d = pkgModal.detail;
            let detailJson = "";
            if (d) {
              const cleaned = {
                heading: (d.heading || pkgModal.name || "").trim(),
                subheading: (d.subheading || "").trim(),
                jenis: d.jenis.map((x) => x.trim()).filter(Boolean),
                durasi: d.durasi.map((x) => x.trim()).filter(Boolean),
                harga: (d.harga || "").trim(),
                bonus: d.bonus.map((x) => x.trim()).filter(Boolean),
              };
              if (cleaned.jenis.length || cleaned.bonus.length || cleaned.harga) detailJson = JSON.stringify(cleaned);
            }
            run(async () => { await unwrap(savePackage({ id: pkgModal.id, brand: pkgModal.brand || brandTab, name: pkgModal.name || "", tier: pkgModal.tier || "", price: Number(pkgModal.price) || 0, period: pkgModal.period || "/ bulan", description: pkgModal.description || "", items: (pkgModal.itemsText || "").split("\n").map((x) => x.trim()).filter(Boolean), featured: Boolean(pkgModal.featured), active: Boolean(pkgModal.active), sort: Number(pkgModal.sort) || 0, moment_detail: detailJson })); setPkgModal(null); });
          }}>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Nama paket</label><input className="input" value={pkgModal.name || ""} onChange={(e) => setPkgModal({ ...pkgModal, name: e.target.value })} required /></div>
              <div><label className="label">Tingkat / tier</label><input className="input" value={pkgModal.tier || ""} onChange={(e) => setPkgModal({ ...pkgModal, tier: e.target.value })} placeholder="mis. Paket Utama" /></div>
              <div><label className="label">Harga (Rp)</label><input type="number" className="input" value={pkgModal.price ?? 0} onChange={(e) => setPkgModal({ ...pkgModal, price: Number(e.target.value) })} /></div>
              <div><label className="label">Periode</label><input className="input" value={pkgModal.period || "/ bulan"} onChange={(e) => setPkgModal({ ...pkgModal, period: e.target.value })} /></div>
              <div className="col-span-2"><label className="label">Deskripsi singkat</label><input className="input" value={pkgModal.description || ""} onChange={(e) => setPkgModal({ ...pkgModal, description: e.target.value })} /></div>
              <div className="col-span-2"><label className="label">Isi paket (satu poin per baris)</label><textarea className="textarea" rows={4} value={pkgModal.itemsText || ""} onChange={(e) => setPkgModal({ ...pkgModal, itemsText: e.target.value })} placeholder={"Billboard 970×250\nNative article\nLaporan performa bulanan"} /></div>
              <div><label className="label">Urutan</label><input type="number" className="input" value={pkgModal.sort ?? 0} onChange={(e) => setPkgModal({ ...pkgModal, sort: Number(e.target.value) })} /></div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="flex items-center gap-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={Boolean(pkgModal.featured)} onChange={(e) => setPkgModal({ ...pkgModal, featured: e.target.checked ? 1 : 0 })} /> Tandai unggulan</label>
                <label className="flex items-center gap-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={Boolean(pkgModal.active)} onChange={(e) => setPkgModal({ ...pkgModal, active: e.target.checked ? 1 : 0 })} /> Paket aktif</label>
              </div>
            </div>

            {/* Format baku paket momen A–D */}
            <div className="mt-4 rounded-xl border border-[#b08736]/40 bg-[#fbf8f1] p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#7d5c22]">Format baku paket momen (A–D)</p>
                  <p className="text-[11px] text-[#5b6478]">Isi untuk paket musiman/momen (mis. PAKET IKLAN 3 IN 1). Kosongkan bila paket kemitraan biasa.</p>
                </div>
                {pkgModal.detail ? (
                  <button type="button" onClick={() => setPkgModal({ ...pkgModal, detail: undefined })} className="btn btn-ghost btn-sm text-rose-600">Hapus format</button>
                ) : (
                  <button type="button" onClick={() => setPkgModal({ ...pkgModal, detail: { heading: pkgModal.name || "", subheading: "", jenis: [""], durasi: [""], harga: pkgModal.price ? formatRp(Number(pkgModal.price)) : "", bonus: [""] } })} className="btn btn-outline btn-sm"><Sparkles className="h-3.5 w-3.5" /> Aktifkan format A–D</button>
                )}
              </div>
              {pkgModal.detail && (
                <div className="mt-3 grid gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="label">Judul (heading)</label><input className="input" value={pkgModal.detail.heading} onChange={(e) => setPkgModal({ ...pkgModal, detail: { ...pkgModal.detail!, heading: e.target.value } })} placeholder="PAKET IKLAN 3 IN 1" /></div>
                    <div><label className="label">Subjudul</label><input className="input" value={pkgModal.detail.subheading || ""} onChange={(e) => setPkgModal({ ...pkgModal, detail: { ...pkgModal.detail!, subheading: e.target.value } })} placeholder="PENAWARAN PAKET IKLAN NATARU DAN IDUL FITRI" /></div>
                  </div>
                  <DetailList label="A. Jenis iklan paket (satu per baris)" items={pkgModal.detail.jenis} onChange={(jenis) => setPkgModal({ ...pkgModal, detail: { ...pkgModal.detail!, jenis } })} />
                  <DetailList label="B. Durasi tayang (satu per baris)" items={pkgModal.detail.durasi} onChange={(durasi) => setPkgModal({ ...pkgModal, detail: { ...pkgModal.detail!, durasi } })} />
                  <div><label className="label">C. Harga (teks tampil)</label><input className="input" value={pkgModal.detail.harga} onChange={(e) => setPkgModal({ ...pkgModal, detail: { ...pkgModal.detail!, harga: e.target.value } })} placeholder="Rp2.000.000 (all in)" /></div>
                  <DetailList label="D. Bonus (satu per baris)" items={pkgModal.detail.bonus} onChange={(bonus) => setPkgModal({ ...pkgModal, detail: { ...pkgModal.detail!, bonus } })} />
                </div>
              )}
            </div>
            <ModalActions pending={pending} onCancel={() => setPkgModal(null)} />
          </form>
        </Modal>
      )}

      {/* ═══ MODAL DEAL ═══ */}
      {dealModal && (
        <Modal title={dealModal.id ? "Ubah Kerja Sama" : "Catat Kerja Sama Iklan"} onClose={() => setDealModal(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(async () => { await unwrap(saveAdDeal({ id: dealModal.id, brand: dealModal.brand || brandTab, contact_id: dealModal.contact_id ?? null, package_id: dealModal.package_id ?? null, slot_ids: dealModal.slotArr || [], title: dealModal.title || "", start_date: dealModal.start_date || "", end_date: dealModal.end_date || "", value: Number(dealModal.value) || 0, status: dealModal.status || "draft", notes: dealModal.notes || "" })); setDealModal(null); }); }}>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><label className="label">Judul kampanye</label><input className="input" value={dealModal.title || ""} onChange={(e) => setDealModal({ ...dealModal, title: e.target.value })} placeholder="mis. Kampanye Akhir Tahun" required /></div>
              <ContactPicker
                label="Mitra"
                contacts={contactsArr}
                value={dealModal.contact_id ?? null}
                onChange={(id) => setDealModal({ ...dealModal, contact_id: id })}
                defaultType="customer"
                noneLabel="— Tanpa mitra —"
                compact
              />
              <div><label className="label">Paket (opsional)</label>
                <select className="select" value={dealModal.package_id ?? ""} onChange={(e) => { const p = bPkgs.find((x) => String(x.id) === e.target.value); setDealModal({ ...dealModal, package_id: p?.id ?? null, value: p && !dealModal.value ? p.price : dealModal.value, title: dealModal.title || p?.name || "" }); }}>
                  <option value="">— tanpa paket —</option>
                  {bPkgs.map((p) => (<option key={p.id} value={p.id}>{p.name} — {formatRp(p.price)}</option>))}
                </select>
              </div>
              <div><label className="label">Mulai</label><input type="date" className="input" value={dealModal.start_date || ""} onChange={(e) => setDealModal({ ...dealModal, start_date: e.target.value })} /></div>
              <div><label className="label">Selesai</label><input type="date" className="input" value={dealModal.end_date || ""} onChange={(e) => setDealModal({ ...dealModal, end_date: e.target.value })} /></div>
              <div><label className="label">Nilai kerja sama (Rp)</label><input type="number" className="input" value={dealModal.value ?? 0} onChange={(e) => setDealModal({ ...dealModal, value: Number(e.target.value) })} /></div>
              <div><label className="label">Status</label>
                <select className="select" value={dealModal.status || "draft"} onChange={(e) => setDealModal({ ...dealModal, status: e.target.value as AdDealRow["status"] })}>
                  {Object.entries(DEAL_STATUS).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="label">Slot yang dipakai</label>
                <div className="flex flex-wrap gap-1.5">
                  {bSlots.map((s) => {
                    const on = (dealModal.slotArr || []).includes(s.id);
                    return (
                      <button key={s.id} type="button" onClick={() => { const cur = new Set(dealModal.slotArr || []); if (on) cur.delete(s.id); else cur.add(s.id); setDealModal({ ...dealModal, slotArr: [...cur] }); }} className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${on ? "border-[#a63d28] bg-[#a63d28] text-white" : "border-[#1f2a44]/15 bg-white text-[#5b6478] hover:border-[#a63d28]/50"}`}>
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="col-span-2"><label className="label">Catatan</label><textarea className="textarea" rows={2} value={dealModal.notes || ""} onChange={(e) => setDealModal({ ...dealModal, notes: e.target.value })} /></div>
            </div>
            <ModalActions pending={pending} onCancel={() => setDealModal(null)} />
          </form>
        </Modal>
      )}

      {/* ═══ MODAL LEDGER ═══ */}
      {ledgerModal && (
        <Modal title={ledgerModal.id ? "Ubah Media / Ledger" : "Tambah Media"} onClose={() => setLedgerModal(null)}>
          <form onSubmit={(e) => { e.preventDefault(); run(async () => { await unwrap(saveLedger({ id: ledgerModal.id, brand: ledgerModal.brand || brandTab, name: ledgerModal.name || "", publisher: ledgerModal.publisher || "", frequency: ledgerModal.frequency || "Bulanan", circulation: Number(ledgerModal.circulation) || 0, readers: Number(ledgerModal.readers) || 0, audience_note: ledgerModal.audience_note || "", active: Boolean(ledgerModal.active) })); setLedgerModal(null); }); }}>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><label className="label">Nama media</label><input className="input" value={ledgerModal.name || ""} onChange={(e) => setLedgerModal({ ...ledgerModal, name: e.target.value })} required /></div>
              <div><label className="label">Penerbit</label><input className="input" value={ledgerModal.publisher || ""} onChange={(e) => setLedgerModal({ ...ledgerModal, publisher: e.target.value })} /></div>
              <div><label className="label">Frekuensi terbit</label><input className="input" value={ledgerModal.frequency || ""} onChange={(e) => setLedgerModal({ ...ledgerModal, frequency: e.target.value })} placeholder="mis. Bulanan / Harian daring" /></div>
              <div><label className="label">Sirkulasi (eks/bulan)</label><input type="number" className="input" value={ledgerModal.circulation ?? 0} onChange={(e) => setLedgerModal({ ...ledgerModal, circulation: Number(e.target.value) })} /></div>
              <div><label className="label">Pembaca (orang/bulan)</label><input type="number" className="input" value={ledgerModal.readers ?? 0} onChange={(e) => setLedgerModal({ ...ledgerModal, readers: Number(e.target.value) })} /></div>
              <div className="col-span-2"><label className="label">Catatan audiens</label><textarea className="textarea" rows={3} value={ledgerModal.audience_note || ""} onChange={(e) => setLedgerModal({ ...ledgerModal, audience_note: e.target.value })} /></div>
              <label className="col-span-2 flex items-center gap-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={Boolean(ledgerModal.active)} onChange={(e) => setLedgerModal({ ...ledgerModal, active: e.target.checked ? 1 : 0 })} /> Media aktif</label>
            </div>
            <ModalActions pending={pending} onCancel={() => setLedgerModal(null)} />
          </form>
        </Modal>
      )}
      {/* ═══ MODAL POSTER ═══ */}
      {posterModal && (
        <Modal title={posterModal.id ? "Ubah Poster" : "Tambah Poster"} onClose={() => setPosterModal(null)}>
          <form onSubmit={(e) => {
            e.preventDefault();
            const image = String(posterModal.image || "").trim();
            const href = String(posterModal.href || "").trim();
            const active = Boolean(posterModal.active);
            const name = String(posterModal.name || "").trim();
            if (image && !gambarPosterAman(image)) { setError("Alamat gambar harus /img/… (huruf kecil, angka, titik, tanda hubung) atau URL https."); return; }
            if (href && !tautanPosterAman(href)) { setError("Tautan tujuan harus http:// atau https:// yang valid."); return; }
            if (active && (!name || !image)) { setError("Poster aktif memerlukan nama dan gambar."); return; }
            run(async () => { await unwrap(savePosterAd({ id: posterModal.id, brand: posterModal.brand || brandTab, name, image, href, active, sort: Number(posterModal.sort) || 0 })); setPosterModal(null); });
          }}>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><label className="label">Nama / keterangan poster</label><input className="input" value={posterModal.name || ""} onChange={(e) => setPosterModal({ ...posterModal, name: e.target.value })} placeholder="mis. Cilegon Enggih" maxLength={160} /></div>
              <div className="col-span-2"><label className="label">Alamat gambar</label><input className="input font-mono text-xs" value={posterModal.image || ""} onChange={(e) => setPosterModal({ ...posterModal, image: e.target.value })} placeholder="/img/iklan-poster-nama-file.jpg" /></div>
              <div className="col-span-2"><label className="label">Tautan tujuan (opsional)</label><input className="input" value={posterModal.href || ""} onChange={(e) => setPosterModal({ ...posterModal, href: e.target.value })} placeholder="https://…" /></div>
              <div><label className="label">Urutan tampil</label><input type="number" className="input" value={posterModal.sort ?? 0} onChange={(e) => setPosterModal({ ...posterModal, sort: Number(e.target.value) })} /></div>
              <label className="flex items-end gap-2 pb-2 text-sm font-semibold text-[#1f2a44]"><input type="checkbox" checked={Boolean(posterModal.active)} onChange={(e) => setPosterModal({ ...posterModal, active: e.target.checked ? 1 : 0 })} /> Aktifkan (tayang)</label>
              {posterModal.image && (
                <div className="col-span-2 flex h-44 items-center justify-center overflow-hidden rounded-xl bg-[#faf7f0] p-3">
                  <PosterImg src={posterModal.image} alt="Pratinjau poster" />
                </div>
              )}
            </div>
            <ModalActions pending={pending} onCancel={() => setPosterModal(null)} />
          </form>
        </Modal>
      )}
    </div>
  );
}

/** Pratinjau poster: bila berkas gambar tidak ada di aplikasi ini (mis. baru diunggah
 *  di situs), tampilkan keterangan alih-alih ikon gambar rusak. */
function PosterImg({ src, alt }: { src: string; alt: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return <span className="px-2 text-center text-[11px] italic leading-snug text-[#5f6a7d]">Pratinjau tidak tersedia di aplikasi ini — berkas gambar ada di situs (folder /img).</span>;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className="max-h-full max-w-full object-contain" onError={() => setBroken(true)} />
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4" onClick={onClose}>
      <div className="my-8 w-full max-w-xl rounded-2xl bg-[#fffdf8] p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-extrabold text-[#1f2a44]">{title}</h3>
          <button type="button" onClick={onClose} className="text-[#5f6a7d] hover:text-[#1f2a44]"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <button type="button" onClick={onCancel} className="btn btn-ghost">Batal</button>
      <button type="submit" className="btn btn-brand" disabled={pending}><Save className="h-4 w-4" /> {pending ? "Menyimpan…" : "Simpan"}</button>
    </div>
  );
}

function DetailList({ label, items, onChange }: { label: string; items: string[]; onChange: (v: string[]) => void }) {
  return (
    <div>
      <label className="label">{label}</label>
      <textarea
        className="textarea"
        rows={Math.min(5, Math.max(2, items.length))}
        value={items.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
      />
    </div>
  );
}
