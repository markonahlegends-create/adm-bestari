import PageTop from "@/components/PageTop";
import TransactionForm from "@/components/TransactionForm";
import { listAccounts, listContacts } from "@/lib/queries";

export const metadata = { title: "Transaksi Baru" };
export const dynamic = "force-dynamic";

export default async function Page() {
  return (
    <>
      <PageTop title="Catat Transaksi" subtitle="Transaksi kas & bank baru" />
      <TransactionForm trx={{}} accounts={await listAccounts()} contacts={await listContacts()} isNew />
    </>
  );
}
