import type { Brand, Company } from "@/lib/types";
import { Kop } from "./Kop";
import { Footer } from "./Footer";
import { formatDate } from "@/lib/format";
import type { BuktiIklan } from "@/lib/bukti-iklan";

/**
 * Lembar lampiran (halaman A4 berikutnya) pada dokumen tagihan.
 * Memuat tangkapan layar ukuran mobile dari setiap posisi iklan yang terpasang,
 * agar klien melihat sendiri bahwa iklan benar-benar tayang di situs.
 */
export function LampiranSheet({
  brand,
  company,
  docNo,
  docDate,
  items,
  note,
}: {
  brand: Brand;
  company: Company;
  docNo: string;
  docDate: string;
  items: BuktiIklan[];
  note?: string;
}) {
  const isKids = brand.key !== "swara-bestari";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const line = isKids ? "#d9cfbd" : "#c9b88e";
  const paper = isKids ? "#fbf7f0" : "#f4efe4";
  const soft = isKids ? "#fffdf8" : "#fbf8f1";
  const host = (brand.website || "").replace(/^https?:\/\//, "");

  return (
    <article className="sheet" style={{ background: paper }}>
      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} compact />
      <div className={`relative ${isKids ? "" : "font-sb-body"} px-9 pb-10 pt-5`} style={{ color: ink }}>
        <div className="mb-3 flex items-start justify-between gap-6">
          <div>
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.24em]" style={{ color: "#5b6478" }}>
              Lampiran · {items.length} penempatan
            </p>
            <h2 className={`mt-1 ${isKids ? "font-bk-display" : "font-sb-display"} text-[22px] font-semibold uppercase leading-none tracking-[0.05em]`} style={{ color: accent }}>
              Bukti Tayang Iklan
            </h2>
            <p className="mt-1 text-[9.5px]" style={{ color: "#5b6478" }}>
              Tangkapan layar ukuran mobile (lebar 390 px) — bukan ilustrasi.
            </p>
          </div>
          <div className="text-right text-[10px] leading-relaxed">
            <p><span style={{ color: "#5b6478" }}>Lampiran untuk: </span><span className="font-bold">{docNo}</span></p>
            <p><span style={{ color: "#5b6478" }}>Tanggal: </span>{formatDate(docDate)}</p>
            {host && <p><span style={{ color: "#5b6478" }}>Situs: </span>{host}</p>}
          </div>
        </div>

        <div className="h-px w-full" style={{ background: line }} />

        <p className="mt-3 text-[9.5px] leading-relaxed" style={{ color: "#4b5670" }}>
          Halaman ini adalah lampiran tagihan. Setiap gambar di bawah diambil langsung dari halaman {brand.name} pada tampilan ponsel,
          sehingga posisi iklan yang ditagihkan dapat diperiksa apa adanya.
        </p>

        <div className="mt-3 grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(items.length, 4))}, minmax(0, 1fr))` }}>
          {items.map((item, i) => (
            <figure key={`${item.src}-${i}`} className="min-w-0">
              <div className="overflow-hidden rounded-[10px] border bg-white" style={{ borderColor: line, boxShadow: "0 6px 18px -12px rgba(20,18,15,.45)" }}>
                <div className="flex items-center justify-between px-2 py-1 text-[7px] font-bold uppercase tracking-[0.12em]" style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
                  <span>{String(i + 1).padStart(2, "0")} · {item.slot || "iklan"}</span>
                  <span style={{ opacity: 0.72 }}>mobile</span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.src}
                  alt={`Tangkapan layar iklan ${item.posisi} di ${brand.name}`}
                  className="block w-full object-cover object-top"
                  style={{ aspectRatio: "390 / 844" }}
                />
              </div>
              <figcaption className="mt-1.5 leading-snug">
                <p className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[9.5px] font-bold`} style={{ color: ink }}>
                  {item.posisi}
                </p>
                {item.ukuran && (
                  <p className="text-[8px] uppercase tracking-[0.1em]" style={{ color: "#5b6478" }}>
                    Slot {item.ukuran}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border" style={{ borderColor: line }}>
          <table className="w-full border-collapse text-[9px]">
            <thead>
              <tr style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
                <th className="px-2 py-1 text-left font-bold uppercase tracking-wider">No</th>
                <th className="px-2 py-1 text-left font-bold uppercase tracking-wider">Posisi penempatan</th>
                <th className="px-2 py-1 text-left font-bold uppercase tracking-wider">Kode slot</th>
                <th className="px-2 py-1 text-left font-bold uppercase tracking-wider">Dimensi</th>
                <th className="px-2 py-1 text-left font-bold uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={`${item.src}-row-${i}`} style={{ borderTop: i ? `1px solid ${line}` : "none", background: i % 2 ? soft : "transparent" }}>
                  <td className="px-2 py-1 align-top">{i + 1}</td>
                  <td className="px-2 py-1 align-top font-semibold" style={{ color: ink }}>{item.posisi}</td>
                  <td className="px-2 py-1 align-top">{item.slot || "—"}</td>
                  <td className="px-2 py-1 align-top tabular-nums">{item.ukuran || "—"}</td>
                  <td className="px-2 py-1 align-top font-semibold" style={{ color: accent }}>Tayang · terverifikasi</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-3 rounded-lg border p-3 text-[9px] leading-relaxed" style={{ borderColor: line, background: soft, color: "#4b5670" }}>
          <p className="font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Cara membaca lampiran</p>
          <p className="mt-0.5">
            Tangkapan layar diambil dari {host || brand.website} pada tampilan ponsel berlebar 390 px. Posisi iklan dapat berubah bila
            halaman diperbarui; materi iklan yang tayang adalah materi yang dikirim pemesan dan disetujui redaksi.
          </p>
          {note && <p className="mt-1 whitespace-pre-line">{note}</p>}
          <p className="mt-1 italic" style={{ color: "#5f6a7d" }}>
            Lampiran ini merupakan bagian tak terpisahkan dari {docNo} yang diterbitkan {company.name}.
          </p>
        </div>
      </div>
      <Footer brand={brand} company={company} />
    </article>
  );
}
