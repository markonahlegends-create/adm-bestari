import { notFound } from "next/navigation";
import PageTop from "@/components/PageTop";
import ContactForm from "@/components/ContactForm";
import { get } from "@/lib/db";
import type { Contact } from "@/lib/types";

export const metadata = { title: "Ubah Kontak" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const contact = await get<Contact>("SELECT * FROM contacts WHERE id = ?", Number(id));
  if (!contact) notFound();
  return (
    <>
      <PageTop title={contact.name} subtitle={contact.company_name || "Detail kontak"} />
      <ContactForm contact={contact} />
    </>
  );
}
