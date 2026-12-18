import PageTop from "@/components/PageTop";
import ContactForm from "@/components/ContactForm";

export const metadata = { title: "Kontak Baru" };
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <>
      <PageTop title="Tambah Kontak" subtitle="Kontak baru" />
      <ContactForm isNew contact={{ type: "customer" }} />
    </>
  );
}
