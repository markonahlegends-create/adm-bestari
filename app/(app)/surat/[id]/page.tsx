import { notFound } from "next/navigation";
import PageTop from "@/components/PageTop";
import LetterEditor from "@/components/LetterEditor";
import { get } from "@/lib/db";
import { getBrands, getCompany, listContacts } from "@/lib/queries";

export const metadata = { title: "Detail Surat" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await get<{ id: number; letter_no: string; brand: string; letter_date: string; type: string; recipient: string; recipient_address: string; subject: string; body: string; meta: string }>(
    "SELECT * FROM letters WHERE id = ?", Number(id)
  );
  if (!row) notFound();
  let meta: Record<string, string> = {};
  try { meta = JSON.parse(row.meta || "{}"); } catch { meta = {}; }
  const brands = await getBrands();
  const company = await getCompany();
  return (
    <>
      <PageTop title={`Surat ${row.letter_no}`} subtitle={row.subject || "Detail surat"} />
      <LetterEditor
        brands={brands}
        company={company}
        contacts={await listContacts()}
        letter={{
          id: row.id,
          letter_no: row.letter_no,
          brand: row.brand,
          letter_date: row.letter_date,
          type: row.type,
          recipient: row.recipient,
          recipient_address: row.recipient_address,
          subject: row.subject,
          body: row.body,
          lampiran: meta.lampiran || "",
          tembusan: meta.tembusan || "",
          signer: meta.signer || "",
          signer_title: meta.signer_title || "",
        }}
      />
    </>
  );
}
