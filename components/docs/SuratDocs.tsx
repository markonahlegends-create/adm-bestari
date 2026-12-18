import type { Brand, Company } from "@/lib/types";
import { Kop, SignatureBlock } from "./Kop";
import { formatDate } from "@/lib/format";
import { Footer } from "./Footer";

export interface LetterData {
  letter_no: string;
  brand: "bestari-kids" | "swara-bestari" | string;
  letter_date: string;
  type: string;
  recipient: string;
  recipient_address: string;
  subject: string;
  body: string;
  meta: Record<string, unknown>;
}

export const LETTER_TYPES: Record<string, { label: string; opening: string; closing: string }> = {
  surat_resmi: {
    label: "Surat Resmi / Dinas",
    opening: "Dengan hormat,",
    closing: "Demikian surat ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.",
  },
  undangan: {
    label: "Surat Undangan",
    opening: "Dengan hormat,",
    closing: "Kami mengharapkan kehadiran Bapak/Ibu. Atas perhatian dan kehadirannya, kami sampaikan terima kasih.",
  },
  penawaran: {
    label: "Surat Penawaran",
    opening: "Dengan hormat,",
    closing: "Demikian penawaran ini kami sampaikan. Kami berharap dapat bekerja sama dengan Bapak/Ibu. Terima kasih.",
  },
  pemberitahuan: {
    label: "Surat Pemberitahuan",
    opening: "Dengan hormat,",
    closing: "Demikian pemberitahuan ini kami sampaikan untuk menjadi perhatian Bapak/Ibu. Terima kasih.",
  },
  permohonan: {
    label: "Surat Permohonan",
    opening: "Dengan hormat,",
    closing: "Demikian permohonan ini kami sampaikan. Atas perhatian dan persetujuan Bapak/Ibu, kami ucapkan terima kasih.",
  },
  keterangan: {
    label: "Surat Keterangan",
    opening: "Yang bertanda tangan di bawah ini menerangkan bahwa:",
    closing: "Demikian surat keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.",
  },
  tugas: {
    label: "Surat Tugas",
    opening: "Yang bertanda tangan di bawah ini menugaskan:",
    closing: "Demikian surat tugas ini diberikan untuk dilaksanakan dengan penuh tanggung jawab.",
  },
  balasan: {
    label: "Surat Balasan",
    opening: "Dengan hormat,",
    closing: "Demikian kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.",
  },
};

export function LetterSheet({
  letter,
  brand,
  company,
  page = "first",
}: {
  letter: LetterData;
  brand: Brand;
  company: Company;
  page?: "first" | "next";
}) {
  const isKids = brand.key !== "swara-bestari";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const meta = letter.meta || {};
  const tpl = LETTER_TYPES[letter.type] ?? LETTER_TYPES.surat_resmi;
  const paragraphs = (letter.body || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const lampiran = typeof meta.lampiran === "string" ? meta.lampiran : "";
  const tembusan = typeof meta.tembusan === "string" ? meta.tembusan : "";

  return (
    <article className="sheet" style={{ background: isKids ? "#fbf7f0" : "#f4efe4" }}>
      {/* Bingkai tipis tepi khusus Swara Bestari */}
      {!isKids && (
        <div className="pointer-events-none absolute inset-[7mm] border" style={{ borderColor: "rgba(176,135,54,.35)" }} aria-hidden="true" />
      )}
      {page === "first" ? <Kop brand={brand} /> : (
        <div className="px-9 pt-6">
          <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: isKids ? "#d9cfbd" : "#c9b88e" }}>
            <span className={`text-[10px] font-bold uppercase tracking-[0.22em]`} style={{ color: accent }}>{brand.name}</span>
            <span className="text-[9px]" style={{ color: "#5f5a4c" }}>Halaman lanjutan · {letter.letter_no}</span>
          </div>
        </div>
      )}

      <div className={`relative ${isKids ? "font-sans" : "font-sb-body"} px-9 pb-8 ${page === "first" ? "pt-4" : "pt-3"}`} style={{ color: ink }}>
        {/* Metadata surat */}
        <div className="flex justify-between gap-6 text-[10.5px] leading-relaxed">
          <table className="border-collapse text-[10.5px]">
            <tbody>
              <tr>
                <td className="w-[62px] py-[1px]" style={{ color: "#5b6478" }}>Nomor</td>
                <td className="py-[1px] font-bold">: {letter.letter_no}</td>
              </tr>
              <tr>
                <td className="py-[1px]" style={{ color: "#5b6478" }}>Lampiran</td>
                <td className="py-[1px]">: {lampiran || "—"}</td>
              </tr>
              <tr>
                <td className="py-[1px]" style={{ color: "#5b6478" }}>Perihal</td>
                <td className="py-[1px] font-bold">: {letter.subject || "—"}</td>
              </tr>
            </tbody>
          </table>
          <p className="whitespace-nowrap text-[10.5px]" style={{ color: "#4b5670" }}>
            {brand.city || company.city}, {formatDate(letter.letter_date)}
          </p>
        </div>

        {/* Alamat tujuan */}
        <div className="mt-5 text-[11px] leading-relaxed">
          <p style={{ color: "#5b6478" }}>Kepada Yth.</p>
          <p className="font-bold">{letter.recipient || "—"}</p>
          {letter.recipient_address && <p className="whitespace-pre-line">{letter.recipient_address}</p>}
        </div>

        {/* Salam & isi */}
        <div className="mt-4 space-y-2.5 text-[11.5px] leading-[1.75]">
          <p>{tpl.opening}</p>
          {paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-line text-justify">{p}</p>
          ))}
          {paragraphs.length === 0 && <p className="italic" style={{ color: "#5f6a7d" }}>Isi surat belum ditulis.</p>}
          <p className="whitespace-pre-line">{tpl.closing}</p>
        </div>

        {/* Tanda tangan */}
        <div className="mt-6 flex justify-end">
          <SignatureBlock
            brand={brand}
            signerName={typeof meta.signer === "string" && meta.signer ? meta.signer : undefined}
            signerTitle={typeof meta.signer_title === "string" && meta.signer_title ? meta.signer_title : undefined}
            place={brand.city || company.city}
            date={formatDate(letter.letter_date)}
          />
        </div>

        {tembusan && (
          <div className="mt-5 text-[9.5px] leading-relaxed" style={{ color: "#5b6478" }}>
            <p className="font-bold">Tembusan:</p>
            {tembusan.split("\n").map((t, i) => (
              <p key={i}>{i + 1}. {t}</p>
            ))}
          </div>
        )}
      </div>

      <Footer brand={brand} company={company} />
    </article>
  );
}
