import PageTop from "@/components/PageTop";
import LetterEditor from "@/components/LetterEditor";
import { getBrands, getCompany, listContacts } from "@/lib/queries";

export const metadata = { title: "Buat Surat" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ brand?: string; type?: string }> }) {
  const sp = await searchParams;
  const brands = await getBrands();
  const company = await getCompany();
  return (
    <>
      <PageTop title="Buat Surat" subtitle="Tulis surat resmi dengan kop Bestari Kids atau Swara Bestari" />
      <LetterEditor
        isNew
        brands={brands}
        company={company}
        contacts={await listContacts()}
        letter={{
          brand: sp.brand === "swara-bestari" ? "swara-bestari" : "bestari-kids",
          letter_date: new Date().toISOString().slice(0, 10),
          type: sp.type || "surat_resmi",
          recipient: "",
          recipient_address: "",
          subject: "",
          body: "",
          lampiran: "",
          tembusan: "",
          signer: "",
          signer_title: "",
        }}
      />
    </>
  );
}
