import type { Brand, Company } from "@/lib/types";
import { Kop } from "./Kop";
import { Footer } from "./Footer";
import { formatDate } from "@/lib/format";
import { barisSlot, labelTarif, type FotoBukti } from "@/lib/bukti-iklan";

/**
 * Lembar lampiran pada dokumen tagihan.
 * Memuat tangkapan layar ukuran mobile atas nama mitra yang dituju, ditambah
 * daftar seluruh slot iklan brand beserta status buktinya.
 */
export function LampiranSheet({
  brand,
  company,
  docNo,
  docDate,
  mitra,
  items,
  note,
  page = 1,
  pages = 1,
  showTabel = true,
}: {
  brand: Brand;
  company: Company;
  docNo: string;
  docDate: string;
  mitra: string;
  items: FotoBukti[];
  note?: string;
  page?: number;
  pages?: number;
  showTabel?: boolean;
}) {
  const isKids = brand.key !== "swara-bestari";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const line = isKids ? "#d9cfbd" : "#c9b88e";
  const paper = isKids ? "#fbf7f0" : "#f4efe4";
  const soft = isKids ? "#fffdf8" : "#fbf8f1";
  const host = (brand.website || "").replace(/^https?:\/\//, "");
  const rows = barisSlot(brand.key, mitra);
  const namaMitra = mitra.trim() || "Pelanggan";
  const punyaMilikMitra = rows.some((r) => r.milikMitra);

  return (
    <article className="sheet" style={{ background: paper }}>
      {!isKids && <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />}
      <Kop brand={brand} compact />
      <div className={`relative ${isKids ? "" : "font-sb-body"} px-9 pb-10 pt-5`} style={{ color: ink }}>
        <div className="mb-3 flex items-start justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[8.5px] font-extrabold uppercase tracking-[0.24em]" style={{ color: "#5b6478" }}>
              Lampiran{page > 1 || pages > 1 ? ` ${page}/${pages}` : ""} · Bukti tayang iklan
            </p>
            <h2 className={`mt-1 ${isKids ? "font-bk-display" : "font-sb-display"} text-[21px] font-semibold uppercase leading-none tracking-[0.05em]`} style={{ color: accent }}>
              Atas Nama {namaMitra}
            </h2>
            <p className="mt-1 text-[9.5px]" style={{ color: "#5b6478" }}>
              Tangkapan layar ukuran mobile (lebar 390 px) dari halaman {brand.name} — bukan ilustrasi.
            </p>
          </div>
          <div className="shrink-0 text-right text-[10px] leading-relaxed">
            <p><span style={{ color: "#5b6478" }}>Lampiran untuk: </span><span className="font-bold">{docNo}</span></p>
            <p><span style={{ color: "#5b6478" }}>Tanggal: </span>{formatDate(docDate)}</p>
            {host && <p><span style={{ color: "#5b6478" }}>Situs: </span>{host}</p>}
            <p><span style={{ color: "#5b6478" }}>Bukti terlampir: </span><span className="font-bold">{items.length} posisi</span></p>
          </div>
        </div>

        <div className="h-px w-full" style={{ background: line }} />

        {items.length > 0 ? (
          <div
            className="mt-3 grid gap-3"
            style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}
          >
            {items.map((item, i) => (
              <figure key={`${item.src}-${i}`} className="min-w-0">
                <div className="overflow-hidden rounded-[10px] border bg-white" style={{ borderColor: accent, boxShadow: "0 6px 18px -12px rgba(20,18,15,.45)" }}>
                  <div className="flex items-center justify-between px-2 py-1 text-[7px] font-bold uppercase tracking-[0.12em]" style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
                    <span>{String(page * 4 - 4 + i + 1).padStart(2, "0")} · {item.slot}</span>
                    <span style={{ opacity: 0.72 }}>mobile</span>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt={`Tangkapan layar iklan ${item.mitra} pada ${item.posisi}`}
                    className="block w-full object-cover object-top"
                    style={{ aspectRatio: "390 / 844" }}
                  />
                </div>
                <figcaption className="mt-1.5 leading-snug">
                  <p className={`${isKids ? "font-bk-display" : "font-sb-display"} text-[9.5px] font-bold`} style={{ color: ink }}>
                    {item.posisi}
                  </p>
                  <p className="text-[8px] uppercase tracking-[0.1em]" style={{ color: "#5b6478" }}>
                    Slot {item.ukuran}
                  </p>
                  <p className="text-[8px] font-semibold" style={{ color: accent }}>
                    Materi: {item.mitra}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed p-4 text-[9.5px] leading-relaxed" style={{ borderColor: line, color: "#4b5670" }}>
            <p className="font-bold" style={{ color: accent }}>Tangkapan layar untuk {namaMitra} belum tersedia.</p>
            <p className="mt-0.5">
              Slot yang ditagihkan tetap tercantum pada daftar di bawah. Unggah tangkapan layar mitra ini melalui panel
              dokumen agar lampiran menampilkan buktinya.
            </p>
          </div>
        )}

        {showTabel && (
          <div className="mt-4 overflow-hidden rounded-lg border" style={{ borderColor: line }}>
            <div className="flex items-center justify-between px-2 py-1 text-[7.5px] font-bold uppercase tracking-[0.16em]" style={{ background: isKids ? "#1f2a44" : "#7d5c22", color: "#fbf8f1" }}>
              <span>Seluruh slot iklan {brand.name} · {rows.length} slot</span>
              <span style={{ opacity: 0.75 }}>status bukti tayang</span>
            </div>
            <table className="w-full border-collapse text-[8.5px]">
              <thead>
                <tr style={{ background: soft, color: "#5b6478" }}>
                  <th className="px-1.5 py-1 text-left font-bold uppercase tracking-wider">No</th>
                  <th className="px-1.5 py-1 text-left font-bold uppercase tracking-wider">Posisi penempatan</th>
                  <th className="px-1.5 py-1 text-left font-bold uppercase tracking-wider">Slot</th>
                  <th className="px-1.5 py-1 text-left font-bold uppercase tracking-wider">Dimensi</th>
                  <th className="px-1.5 py-1 text-left font-bold uppercase tracking-wider">Tarif</th>
                  <th className="px-1.5 py-1 text-left font-bold uppercase tracking-wider">Bukti / materi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => {
                  const terlampir = items.some((f) => f.src === row.foto?.src);
                  return (
                    <tr
                      key={row.slot}
                      style={{
                        borderTop: `1px solid ${line}`,
                        background: row.milikMitra ? (isKids ? "#f6ece2" : "#f2ecdd") : i % 2 ? soft : "transparent",
                      }}
                    >
                      <td className="px-1.5 py-[3px] align-top">{i + 1}</td>
                      <td className="px-1.5 py-[3px] align-top font-semibold" style={{ color: row.milikMitra ? accent : ink }}>
                        {row.posisi}
                      </td>
                      <td className="px-1.5 py-[3px] align-top" style={{ color: "#4b5670" }}>{row.nama}</td>
                      <td className="px-1.5 py-[3px] align-top tabular-nums" style={{ color: "#4b5670" }}>{row.ukuran}</td>
                      <td className="px-1.5 py-[3px] align-top" style={{ color: "#4b5670" }}>{labelTarif(row.tarif)}</td>
                      <td className="px-1.5 py-[3px] align-top font-semibold" style={{ color: row.milikMitra ? accent : "#5f6a7d" }}>
                        {row.milikMitra
                          ? terlampir
                            ? "Tayang · bukti terlampir"
                            : "Tayang · materi mitra ini"
                          : row.foto
                            ? `Materi mitra lain (${row.foto.mitra})`
                            : "Belum ada tangkapan layar"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-3 rounded-lg border p-3 text-[9px] leading-relaxed" style={{ borderColor: line, background: soft, color: "#4b5670" }}>
          <p className="font-extrabold uppercase tracking-[0.16em]" style={{ color: accent }}>Cara membaca lampiran</p>
          <p className="mt-0.5">
            {punyaMilikMitra
              ? `Baris yang disorot adalah posisi yang materinya milik ${namaMitra}.`
              : `Materi ${namaMitra} belum terekam pada tangkapan layar; slot yang ditagihkan tetap terdaftar pada tabel di atas.`}{" "}
            Tangkapan layar diambil dari {host || brand.website} pada tampilan ponsel berlebar 390 px; posisi iklan dapat berubah bila
            halaman diperbarui.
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
