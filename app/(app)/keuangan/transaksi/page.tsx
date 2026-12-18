import Link from "next/link";
import PageTop from "@/components/PageTop";
import FilterBar from "@/components/FilterBar";
import { PageHeader, StatCard, EmptyState } from "@/components/ui";
import { all, get } from "@/lib/db";
import { formatRp, formatDateShort } from "@/lib/format";
import { brandLabel } from "@/lib/brands";
import { cashAccountsBalances } from "@/lib/accounting";
import DeleteButton from "@/components/DeleteButton";
import { deleteTransaction } from "@/app/actions/finance";
import { Plus, Pencil, TrendingUp, TrendingDown, Banknote } from "lucide-react";

export const metadata = { title: "Transaksi Kas & Bank" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; brand?: string; kind?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const where: string[] = ["1=1"];
  const params: unknown[] = [];
  if (sp.q) {
    where.push("(lower(t.trx_no) LIKE ? OR lower(t.description) LIKE ? OR lower(t.reference) LIKE ?)");
    const q = `%${sp.q.toLowerCase()}%`; params.push(q, q, q);
  }
  if (sp.brand) { where.push("t.brand = ?"); params.push(sp.brand); }
  if (sp.kind) { where.push("t.kind = ?"); params.push(sp.kind); }
  if (sp.from) { where.push("t.trx_date >= ?"); params.push(sp.from); }
  if (sp.to) { where.push("t.trx_date <= ?"); params.push(sp.to); }

  const rows = await all<{ id: number; kind: string; trx_no: string; trx_date: string; brand: string; description: string; amount: number; payment_method: string; reference: string; account_name: string; category_name: string; contact_name: string; doc_id: number | null }>(
    `SELECT t.id, t.kind, t.trx_no, t.trx_date, t.brand, t.description, t.amount, t.payment_method, t.reference, t.doc_id,
            COALESCE(ac.name, t.account_code) AS account_name, COALESCE(cat.name, t.category) AS category_name, COALESCE(c.name, '') AS contact_name
       FROM transactions t
       LEFT JOIN accounts ac ON ac.code = t.account_code
       LEFT JOIN accounts cat ON cat.code = t.category
       LEFT JOIN contacts c ON c.id = t.contact_id
      WHERE ${where.join(" AND ")}
      ORDER BY t.trx_date DESC, t.id DESC LIMIT 500`,
    ...params
  );
  const income = rows.filter((r) => r.kind === "income").reduce((s, r) => s + r.amount, 0);
  const expense = rows.filter((r) => r.kind === "expense").reduce((s, r) => s + r.amount, 0);
  const balances = await cashAccountsBalances(new Date().toISOString().slice(0, 10));
  const totalCash = balances.reduce((s, b) => s + b.balance, 0);

  return (
    <>
      <PageTop title="Transaksi Kas & Bank" subtitle="Pencatatan penerimaan dan pengeluaran kas — otomatis menjadi jurnal" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle
          title="Transaksi Kas & Bank"
          desc="Catat beban operasional, pendapatan lain, dan mutasi kas/bank. Setiap transaksi otomatis membentuk jurnal umum berpasangan."
          actions={<Link href="/keuangan/transaksi/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Catat Transaksi</Link>}
        />

        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total penerimaan (terfilter)" value={formatRp(income)} tone="green" icon={<TrendingUp className="h-4 w-4" />} />
          <StatCard label="Total pengeluaran (terfilter)" value={formatRp(expense)} tone="rose" icon={<TrendingDown className="h-4 w-4" />} />
          <StatCard label="Selisih" value={formatRp(income - expense)} tone={income - expense >= 0 ? "navy" : "brand"} />
          <StatCard label="Saldo kas & bank" value={formatRp(totalCash)} hint="Semua akun kas/bank hari ini" tone="gold" icon={<Banknote className="h-4 w-4" />} href="/laporan/arus-kas" />
        </div>

        <FilterBar
          searchPlaceholder="Cari transaksi, referensi…"
          fields={[
            { name: "kind", type: "select", label: "Jenis", options: [{ value: "expense", label: "Pengeluaran" }, { value: "income", label: "Pendapatan" }] },
            { name: "brand", type: "select", label: "Brand", options: [{ value: "bestari-kids", label: "Bestari Kids" }, { value: "swara-bestari", label: "Swara Bestari" }] },
          ]}
        />

        {rows.length === 0 ? (
          <EmptyState title="Belum ada transaksi" desc="Catat transaksi pertama Anda — sewa, gaji, honor penulis, atau pendapatan lain." action={<Link href="/keuangan/transaksi/baru" className="btn btn-brand btn-sm"><Plus className="h-4 w-4" /> Catat Transaksi</Link>} />
        ) : (
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>No. Transaksi</th>
                    <th>Deskripsi</th>
                    <th>Akun Beban / Pendapatan</th>
                    <th>Kas / Bank</th>
                    <th>Brand</th>
                    <th className="num">Jumlah</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="whitespace-nowrap text-xs">{formatDateShort(r.trx_date)}</td>
                      <td className="font-mono text-[11px] font-bold text-[#1f2a44]">{r.trx_no}</td>
                      <td className="max-w-[240px]">
                        <p className="truncate font-semibold text-[#1f2a44]">{r.description || "—"}</p>
                        <p className="text-[11px] text-[#5f6a7d]">{r.contact_name || r.payment_method}{r.reference ? ` · ${r.reference}` : ""}</p>
                      </td>
                      <td className="text-xs">{r.category_name}</td>
                      <td className="text-xs text-[#5b6478]">{r.account_name}</td>
                      <td className="text-xs font-semibold text-[#5b6478]">{brandLabel(r.brand)}</td>
                      <td className={`num font-bold ${r.kind === "income" ? "text-emerald-700" : "text-rose-600"}`}>{r.kind === "income" ? "+" : "−"} {formatRp(r.amount)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-0.5">
                          {!r.doc_id && <Link href={`/keuangan/transaksi/${r.id}`} className="btn btn-ghost btn-sm" title="Ubah"><Pencil className="h-3.5 w-3.5" /></Link>}
                          <DeleteButton action={deleteTransaction.bind(null, r.id)} confirmText={`Hapus transaksi ${r.trx_no}? Jurnal terkait ikut dihapus.`} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={6}>Total terfilter ({rows.length} transaksi)</td>
                    <td className="num">{formatRp(income - expense)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
