import type { Brand, Company, InvoiceItem } from "@/lib/types";
import { Kop, SignatureBlock } from "./Kop";
import { Footer } from "./Footer";
import { formatRp, formatDate, terbilang, formatNumber } from "@/lib/format";

interface SheetProps {
  brand: Brand;
  company: Company;
}

function DocTitle({ brand, title, subtitle, no, date, dueLabel, due }: { brand: Brand; title: string; subtitle?: string; no: string; date: string; dueLabel?: string; due?: string }) {
  const isKids = brand.key !== "swara-bestari";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const ink = isKids ? "#1f2a44" : "#14120f";
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[24px] font-semibold uppercase leading-none tracking-[0.06em]`} style={{ color: accent }}>
          {title}
        </h2>
        {subtitle && <p className={`mt-1 text-[10px] uppercase tracking-[0.2em]`} style={{ color: "#5b6478" }}>{subtitle}</p>}
      </div>
      <div className={`${isKids ? "" : "font-sb-sans"} text-right text-[10.5px] leading-relaxed`} style={{ color: ink }}>
        <p><span style={{ color: "#5b6478" }}>Nomor: </span><span className="font-bold">{no}</span></p>
        <p><span style={{ color: "#5b6478" }}>Tanggal: </span>{formatDate(date)}</p>
        {due && <p><span style={{ color: "#5b6478" }}>{dueLabel ?? "Jatuh tempo"}: </span><span className="font-bold">{formatDate(due)}</span></p>}
      </div>
    </div>
  );
}

export function InvoiceSheet({
  brand,
  company,
  doc,
  contact,
  title = "Invoice",
  subtitle = "Faktur Penjualan",
  dueLabel = "Jatuh tempo",
}: SheetProps & {
  doc: { doc_no: string; doc_date: string; due_date: string; brand: string; title: string; notes: string; terms: string; ref_no?: string; items_parsed: InvoiceItem[]; subtotal: number; discount_total: number; tax_total: number; total: number; paid?: number; status: string; meta_parsed?: Record<string, unknown> };
  contact?: { name: string; company_name: string; address: string; email: string; phone: string; npwp?: string };
  title?: string;
  subtitle?: string;
  dueLabel?: string;
}) {
  const isKids = brand.key !== "swara-bestari";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const meta = doc.meta_parsed ?? {};
  const items = doc.items_parsed ?? [];
  const poNo = typeof meta.po_no === "string" ? meta.po_no : doc.ref_no || "";
  const metaRows = Array.isArray(meta.info) ? (meta.info as { label: string; value: string }[]) : [];
  return (
    <article className="sheet" style={{ background: isKids ? "#fbf7f0" : "#f4efe4" }}>
      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} compact />
      <div className={`relative ${isKids ? "" : "font-sb-body"} px-9 pb-10 pt-5`} style={{ color: ink }}>
        <DocTitle brand={brand} title={title} subtitle={subtitle} no={doc.doc_no} date={doc.doc_date} due={doc.due_date} dueLabel={dueLabel} />

        <div className="mb-4 grid grid-cols-2 gap-4">
          <div className="rounded-lg border p-3" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: "#5f6a7d" }}>Ditagihkan kepada</p>
            <p className={`mt-1 text-[13px] font-bold ${isKids ? "font-bk-display" : "font-sb-display"}`} style={{ color: ink }}>{contact?.name || "Pelanggan Umum"}</p>
            {contact?.company_name && contact.company_name !== contact.name && <p className="text-[10px]">{contact.company_name}</p>}
            {contact?.address && <p className="mt-0.5 whitespace-pre-line text-[10px] leading-snug" style={{ color: "#4b5670" }}>{contact.address}</p>}
            <p className="mt-1 text-[10px]" style={{ color: "#4b5670" }}>{[contact?.email, contact?.phone].filter(Boolean).join(" · ")}</p>
            {contact?.npwp && <p className="text-[10px]" style={{ color: "#4b5670" }}>NPWP: {contact.npwp}</p>}
          </div>
          <div className="rounded-lg border p-3 text-[10px] leading-relaxed" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: "#5f6a7d" }}>Penerbit</p>
            <p className="mt-1 font-bold" style={{ color: ink }}>{company.name}</p>
            <p style={{ color: "#4b5670" }}>{company.address}, {company.city} {company.postal_code}</p>
            <p style={{ color: "#4b5670" }}>{company.phone} · {company.email}</p>
            {company.npwp && <p style={{ color: "#4b5670" }}>NPWP: {company.npwp}</p>}
            {poNo && <p className="mt-1" style={{ color: "#4b5670" }}>Ref. PO: <span className="font-semibold">{poNo}</span></p>}
          </div>
        </div>

        {doc.title && (
          <p className="mb-3 text-[11px]">
            <span style={{ color: "#5b6478" }}>Perihal: </span>
            <span className="font-bold">{doc.title}</span>
          </p>
        )}

        <div className="overflow-hidden rounded-lg border" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e" }}>
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">No</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Deskripsi</th>
                <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Qty</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Satuan</th>
                <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Harga</th>
                <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => {
                const gross = Number(it.qty) * Number(it.price);
                const net = gross - Math.min(Number(it.discount) || 0, gross);
                return (
                  <tr key={i} style={{ borderTop: i ? `1px solid ${isKids ? "#e9e0cf" : "#ddd2bb"}` : "none" }}>
                    <td className="px-2 py-1.5 align-top">{i + 1}</td>
                    <td className="px-2 py-1.5 align-top">
                      <p className="font-semibold" style={{ color: ink }}>{it.description}</p>
                      {Number(it.discount) > 0 && <p className="text-[9px]" style={{ color: "#6b4a38" }}>Diskon {formatRp(it.discount)}</p>}
                      {Number(it.tax_rate) > 0 && <p className="text-[9px]" style={{ color: "#5b6478" }}>PPN {it.tax_rate}%</p>}
                    </td>
                    <td className="px-2 py-1.5 text-right align-top tabular-nums">{formatNumber(it.qty)}</td>
                    <td className="px-2 py-1.5 align-top">{it.unit || "—"}</td>
                    <td className="px-2 py-1.5 text-right align-top tabular-nums">{formatRp(it.price)}</td>
                    <td className="px-2 py-1.5 text-right align-top font-semibold tabular-nums">{formatRp(net)}</td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-2 py-4 text-center italic" style={{ color: "#5f6a7d" }}>Belum ada item</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-between gap-4">
          <div className="max-w-[54%] text-[9.5px] leading-relaxed" style={{ color: "#4b5670" }}>
            <p className="font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Terbilang</p>
            <p className={`${isKids ? "font-bk-display" : "font-sb-body"} text-[11px] font-semibold italic`} style={{ color: ink }}>{terbilang(doc.total)}</p>
            {metaRows.length > 0 && (
              <table className="mt-2 border-collapse text-[9.5px]">
                <tbody>
                  {metaRows.map((r, i) => (
                    <tr key={i}>
                      <td className="pr-2 align-top" style={{ color: "#5b6478" }}>{r.label}</td>
                      <td className="align-top font-semibold">: {r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {doc.notes && (
              <div className="mt-2">
                <p className="font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Catatan</p>
                <p className="whitespace-pre-line">{doc.notes}</p>
              </div>
            )}
            {doc.terms && (
              <div className="mt-2">
                <p className="font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Syarat &amp; Ketentuan</p>
                <p className="whitespace-pre-line">{doc.terms}</p>
              </div>
            )}
          </div>

          <div className="w-[240px] shrink-0 text-[10.5px]">
            <div className="space-y-1 rounded-lg border p-3" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
              <Row label="Subtotal" value={formatRp(doc.subtotal)} />
              {Number(doc.discount_total) > 0 && <Row label="Diskon" value={`− ${formatRp(doc.discount_total)}`} />}
              {Number(doc.tax_total) > 0 && <Row label="PPN" value={formatRp(doc.tax_total)} />}
              <div className="my-1 h-px" style={{ background: isKids ? "#d9cfbd" : "#c9b88e" }} />
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase tracking-wider" style={{ color: accent }}>Total</span>
                <span className="text-[14px] font-extrabold" style={{ color: ink }}>{formatRp(doc.total)}</span>
              </div>
              {typeof doc.paid === "number" && doc.paid > 0 && (
                <>
                  <Row label="Dibayar" value={`− ${formatRp(doc.paid)}`} />
                  <div className="flex items-center justify-between font-bold">
                    <span>Sisa tagihan</span>
                    <span>{formatRp(Math.max(0, doc.total - doc.paid))}</span>
                  </div>
                </>
              )}
            </div>

            <div className="mt-3 rounded-lg border p-3 text-[9.5px] leading-relaxed" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
              <p className="font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Pembayaran</p>
              <p className="mt-0.5 font-bold">{company.bank_name || brand.bankName}</p>
              <p>No. Rekening: <span className="font-bold">{company.bank_account || brand.bankAccount}</span></p>
              <p>a.n. {company.bank_holder || brand.bankHolder}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-end justify-between gap-4">
          <p className="text-[9px] italic" style={{ color: "#5f6a7d" }}>
            Dokumen ini diterbitkan secara elektronik oleh {company.name} dan sah tanpa tanda tangan basah.
          </p>
          <SignatureBlock brand={brand} place={brand.city || company.city} date={formatDate(doc.doc_date)} compact />
        </div>
      </div>
      <Footer brand={brand} company={company} />
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between" style={{ color: "#4b5670" }}>
      <span>{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}

export function ReceiptSheet({
  brand,
  company,
  doc,
  contact,
}: SheetProps & {
  doc: { doc_no: string; doc_date: string; total: number; title: string; notes: string; items_parsed: InvoiceItem[]; meta_parsed: Record<string, unknown>; ref_no?: string };
  contact?: { name: string; company_name: string; address: string; phone: string };
}) {
  const isKids = brand.key !== "swara-bestari";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const meta = doc.meta_parsed ?? {};
  const forInvoice = typeof meta.for_invoice === "string" ? meta.for_invoice : doc.ref_no || "";
  const method = typeof meta.method === "string" ? meta.method : "Transfer Bank";
  const account = typeof meta.account === "string" ? meta.account : company.bank_name;
  return (
    <article className="sheet" style={{ background: isKids ? "#fbf7f0" : "#f4efe4" }}>
      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} />
      <div className={`relative ${isKids ? "" : "font-sb-body"} px-9 pb-10 pt-5`} style={{ color: ink }}>
        {/* Nomor & tanggal */}
        <div className="flex justify-between">
          <div>
            <h2 className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[26px] font-semibold uppercase tracking-[0.2em]`} style={{ color: accent }}>Kuitansi</h2>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em]" style={{ color: "#5b6478" }}>Tanda Terima Pembayaran</p>
          </div>
          <div className="text-right text-[10.5px]">
            <p><span style={{ color: "#5b6478" }}>No. </span><span className="font-bold">{doc.doc_no}</span></p>
            <p>{brand.city || company.city}, {formatDate(doc.doc_date)}</p>
          </div>
        </div>

        {/* Kartu kuitansi */}
        <div className="relative mt-6 border-2" style={{ borderColor: isKids ? "#1f2a44" : "#7d5c22", background: isKids ? "#fffdf8" : "#fbf8f1", borderRadius: isKids ? 12 : 2 }}>
          <div
            className="flex items-center justify-between px-5 py-2.5"
            style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1", borderTopLeftRadius: isKids ? 9 : 0, borderTopRightRadius: isKids ? 9 : 0 }}
          >
            <span className="text-[9.5px] font-extrabold uppercase tracking-[0.26em]">Kuitansi Resmi</span>
            <span className="text-[9.5px] font-bold tracking-[0.1em]">{doc.doc_no}</span>
          </div>
          <div className="space-y-3 px-5 py-4 text-[11px] leading-relaxed">
            <div className="grid grid-cols-[128px_1fr] gap-y-2">
              <span style={{ color: "#5b6478" }}>Telah terima dari</span>
              <span className="font-bold" style={{ color: ink }}>{contact?.name || "—"}{contact?.company_name && contact.company_name !== contact.name ? ` (${contact.company_name})` : ""}</span>
              <span style={{ color: "#5b6478" }}>Uang sejumlah</span>
              <span>
                <span className={`${isKids ? "font-bk-display" : "font-sb-body"} block text-[12.5px] font-semibold italic`}>{terbilang(doc.total)}</span>
              </span>
              <span style={{ color: "#5b6478" }}>Untuk pembayaran</span>
              <span>{doc.title || forInvoice || "Pembayaran"}</span>
              <span style={{ color: "#5b6478" }}>Cara pembayaran</span>
              <span>{method}{account ? ` — ${account}` : ""}</span>
              {forInvoice && (
                <>
                  <span style={{ color: "#5b6478" }}>Referensi</span>
                  <span className="font-semibold">{forInvoice}</span>
                </>
              )}
            </div>

            <div className="flex items-end justify-between gap-4 border-t pt-3" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2" }}>
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.2em]" style={{ color: accent }}>Jumlah</p>
                <p className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[26px] font-extrabold leading-none`} style={{ color: ink }}>
                  {formatRp(doc.total)}
                </p>
                {doc.notes && <p className="mt-2 max-w-[260px] text-[9.5px]" style={{ color: "#4b5670" }}>{doc.notes}</p>}
              </div>
              <SignatureBlock brand={brand} date={formatDate(doc.doc_date)} compact showStamp />
            </div>
          </div>
          {/* perforasi artistik */}
          {isKids ? (
            <svg className="absolute -right-2 top-1/2 hidden -translate-y-1/2" width="24" height="70" viewBox="0 0 24 70" aria-hidden="true">
              <circle cx="6" cy="10" r="2" fill="#fbf7f0" /><circle cx="6" cy="35" r="2" fill="#fbf7f0" /><circle cx="6" cy="60" r="2" fill="#fbf7f0" />
            </svg>
          ) : (
            <div className="absolute -left-[5px] top-1/2 hidden h-16 w-2.5 -translate-y-1/2 rounded-full" style={{ background: "#f4efe4" }} />
          )}
        </div>

        <p className="mt-5 text-[9px] italic" style={{ color: "#5f6a7d" }}>
          Kuitansi ini sah sebagai bukti penerimaan pembayaran yang dikeluarkan oleh {company.name}.
        </p>
      </div>
      <Footer brand={brand} company={company} />
    </article>
  );
}

export function NotaSheet({
  brand,
  company,
  doc,
  contact,
}: SheetProps & {
  doc: { doc_no: string; doc_date: string; brand: string; title: string; notes: string; items_parsed: InvoiceItem[]; subtotal: number; discount_total: number; tax_total: number; total: number; paid?: number; status: string; meta_parsed?: Record<string, unknown> };
  contact?: { name: string; company_name: string; address: string; phone: string };
}) {
  const isKids = brand.key !== "swara-bestari";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const items = doc.items_parsed ?? [];
  const meta = doc.meta_parsed ?? {};
  const tunai = Number(meta.tunai) || 0;
  const kembali = tunai > 0 ? Math.max(0, tunai - doc.total) : 0;
  return (
    <article className="sheet" style={{ background: isKids ? "#fbf7f0" : "#f4efe4" }} >
      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} compact />
      <div className={`relative ${isKids ? "" : "font-sb-body"} px-9 pb-10 pt-5`} style={{ color: ink }}>
        <DocTitle brand={brand} title="Nota" subtitle="Nota Penjualan / Pengiriman Barang" no={doc.doc_no} date={doc.doc_date} />
        <div className="mb-3 flex items-end justify-between text-[10.5px]">
          <div>
            <p style={{ color: "#5b6478" }}>Kepada</p>
            <p className="font-bold">{contact?.name || "Pelanggan Umum"}</p>
            {contact?.address && <p style={{ color: "#4b5670" }}>{contact.address}</p>}
            {contact?.phone && <p style={{ color: "#4b5670" }}>{contact.phone}</p>}
          </div>
          {doc.title && <p className="text-right"><span style={{ color: "#5b6478" }}>Perihal: </span><span className="font-semibold">{doc.title}</span></p>}
        </div>

        <div className="overflow-hidden rounded-lg border" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e" }}>
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr style={{ background: isKids ? "#f1e7d8" : "#e6ddc9", color: ink }}>
                <th className="px-2 py-1.5 text-left font-extrabold uppercase tracking-wider">No</th>
                <th className="px-2 py-1.5 text-left font-extrabold uppercase tracking-wider">Nama Barang / Jasa</th>
                <th className="px-2 py-1.5 text-right font-extrabold uppercase tracking-wider">Qty</th>
                <th className="px-2 py-1.5 text-right font-extrabold uppercase tracking-wider">Harga</th>
                <th className="px-2 py-1.5 text-right font-extrabold uppercase tracking-wider">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => {
                const gross = Number(it.qty) * Number(it.price);
                const net = gross - Math.min(Number(it.discount) || 0, gross);
                return (
                  <tr key={i} style={{ borderTop: `1px solid ${isKids ? "#e9e0cf" : "#ddd2bb"}` }}>
                    <td className="px-2 py-1.5">{i + 1}</td>
                    <td className="px-2 py-1.5 font-semibold">{it.description}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{formatNumber(it.qty)} {it.unit}</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{formatRp(it.price)}</td>
                    <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{formatRp(net)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ borderTop: `2px solid ${isKids ? "#1f2a44" : "#7d5c22"}` }}>
                <td colSpan={4} className="px-2 py-1.5 text-right font-extrabold uppercase tracking-wider">Total</td>
                <td className="px-2 py-1.5 text-right text-[12px] font-extrabold tabular-nums">{formatRp(doc.total)}</td>
              </tr>
              {tunai > 0 && (
                <>
                  <tr style={{ borderTop: `1px solid ${isKids ? "#e9e0cf" : "#ddd2bb"}` }}>
                    <td colSpan={4} className="px-2 py-1.5 text-right">Tunai</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{formatRp(tunai)}</td>
                  </tr>
                  <tr style={{ borderTop: `1px solid ${isKids ? "#e9e0cf" : "#ddd2bb"}` }}>
                    <td colSpan={4} className="px-2 py-1.5 text-right">Kembali</td>
                    <td className="px-2 py-1.5 text-right tabular-nums">{formatRp(kembali)}</td>
                  </tr>
                </>
              )}
            </tfoot>
          </table>
        </div>

        <div className="mt-3 flex items-start justify-between gap-4 text-[9.5px]">
          <div className="max-w-[60%] leading-relaxed" style={{ color: "#4b5670" }}>
            <p><span className="font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Terbilang: </span>{terbilang(doc.total)}</p>
            {doc.notes && <p className="mt-1 whitespace-pre-line">{doc.notes}</p>}
            <p className="mt-2 italic" style={{ color: "#5f6a7d" }}>Barang/jasa yang sudah dibeli tidak dapat dikembalikan tanpa kesepakatan.*</p>
          </div>
          <SignatureBlock brand={brand} place={brand.city || company.city} date={formatDate(doc.doc_date)} compact showStamp={false} />
        </div>
      </div>
      <Footer brand={brand} company={company} />
    </article>
  );
}

export function DeliverySheet({
  brand,
  company,
  doc,
  contact,
}: SheetProps & {
  doc: { doc_no: string; doc_date: string; brand: string; title: string; notes: string; items_parsed: InvoiceItem[]; total: number; ref_no?: string; items?: unknown; meta_parsed?: Record<string, unknown> };
  contact?: { name: string; company_name: string; address: string; phone: string };
}) {
  const isKids = brand.key !== "swara-bestari";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const items = doc.items_parsed ?? [];
  const meta = doc.meta_parsed ?? {};
  const pengirim = typeof meta.pengirim === "string" ? meta.pengirim : "";
  const kendaraan = typeof meta.kendaraan === "string" ? meta.kendaraan : "";
  const alamatKirim = typeof meta.alamat_kirim === "string" ? meta.alamat_kirim : contact?.address || "";
  return (
    <article className="sheet" style={{ background: isKids ? "#fbf7f0" : "#f4efe4" }}>
      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} compact />
      <div className={`relative ${isKids ? "" : "font-sb-body"} px-9 pb-10 pt-5`} style={{ color: ink }}>
        <DocTitle brand={brand} title="Surat Jalan" subtitle="Bukti Pengiriman Barang" no={doc.doc_no} date={doc.doc_date} due={doc.meta_parsed?.tgl_kirim as string | undefined} dueLabel="Tgl. kirim" />

        <div className="mb-3 grid grid-cols-2 gap-4 text-[10.5px]">
          <div className="rounded-lg border p-3" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: "#5f6a7d" }}>Tujuan Kirim</p>
            <p className="mt-1 font-bold">{contact?.name || "—"}</p>
            {contact?.company_name && contact.company_name !== contact.name && <p>{contact.company_name}</p>}
            <p className="whitespace-pre-line" style={{ color: "#4b5670" }}>{alamatKirim || "—"}</p>
            {contact?.phone && <p style={{ color: "#4b5670" }}>{contact.phone}</p>}
          </div>
          <div className="rounded-lg border p-3 text-[10px] leading-relaxed" style={{ borderColor: isKids ? "#e6dcc8" : "#d8ccb2", background: isKids ? "#fffdf8" : "#fbf8f1" }}>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.2em]" style={{ color: "#5f6a7d" }}>Pengiriman</p>
            {doc.ref_no && <p><span style={{ color: "#5b6478" }}>Ref. Invoice: </span><span className="font-semibold">{doc.ref_no}</span></p>}
            {pengirim && <p><span style={{ color: "#5b6478" }}>Pengirim: </span>{pengirim}</p>}
            {kendaraan && <p><span style={{ color: "#5b6478" }}>Kendaraan: </span>{kendaraan}</p>}
            {doc.title && <p><span style={{ color: "#5b6478" }}>Keterangan: </span>{doc.title}</p>}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e" }}>
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">No</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Nama Barang</th>
                <th className="px-2 py-1.5 text-right font-bold uppercase tracking-wider">Qty</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Satuan</th>
                <th className="px-2 py-1.5 text-left font-bold uppercase tracking-wider">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, i) => (
                <tr key={i} style={{ borderTop: i ? `1px solid ${isKids ? "#e9e0cf" : "#ddd2bb"}` : "none" }}>
                  <td className="px-2 py-1.5">{i + 1}</td>
                  <td className="px-2 py-1.5 font-semibold">{it.description}</td>
                  <td className="px-2 py-1.5 text-right tabular-nums">{formatNumber(it.qty)}</td>
                  <td className="px-2 py-1.5">{it.unit || "pcs"}</td>
                  <td className="px-2 py-1.5">{meta.keterangan_item ? "" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {doc.notes && <p className="mt-2 text-[10px]" style={{ color: "#4b5670" }}><span className="font-bold">Catatan: </span>{doc.notes}</p>}

        <div className="mt-8 grid grid-cols-3 gap-4 text-center text-[10px]">
          {[
            { t: "Pengirim / Ekspedisi", s: "Dikirim oleh" },
            { t: "Penerima", s: "Diterima oleh" },
            { t: "Hormat kami", s: company.name },
          ].map((b) => (
            <div key={b.t}>
              <p className="font-bold" style={{ color: ink }}>{b.t}</p>
              <p style={{ color: "#5f6a7d" }}>{b.s}</p>
              <div className="mx-auto mt-1 h-14 w-28 border-b" style={{ borderColor: isKids ? "#1f2a44" : "#7d5c22" }} />
              <p className="mt-1" style={{ color: "#5f6a7d" }}>( ................................ )</p>
            </div>
          ))}
        </div>
      </div>
      <Footer brand={brand} company={company} />
    </article>
  );
}
