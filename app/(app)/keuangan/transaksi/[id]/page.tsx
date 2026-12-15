import { notFound } from "next/navigation";
import PageTop from "@/components/PageTop";
import TransactionForm from "@/components/TransactionForm";
import { get } from "@/lib/db";
import { listAccounts, listContacts } from "@/lib/queries";
import type { TransactionRow } from "@/lib/types";

export const metadata = { title: "Ubah Transaksi" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trx = await get<TransactionRow>("SELECT * FROM transactions WHERE id = ?", Number(id));
  if (!trx) notFound();
  return (
    <>
      <PageTop title={`Ubah ${trx.trx_no}`} subtitle="Transaksi kas & bank" />
      <TransactionForm trx={trx} accounts={await listAccounts()} contacts={await listContacts()} />
    </>
  );
}
