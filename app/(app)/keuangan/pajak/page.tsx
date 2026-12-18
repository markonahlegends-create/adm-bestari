import PageTop from "@/components/PageTop";
import { PageHeader, StatCard, SectionCard } from "@/components/ui";
import { all, get } from "@/lib/db";
import { formatRp, formatDateShort } from "@/lib/format";
import { brandLabel } from "@/lib/brands";
import { monthPeriod } from "@/lib/dates";
import { BadgePercent, Receipt, Landmark } from "lucide-react";

export const metadata = { title: "Pajak" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ ym?: string }> }) {
  const sp = await searchParams;
  const ym = sp.ym || new Date().toISOString().slice(0, 7);
  const { from, to } = monthPeriod(ym);

  const taxes = await all<{ id: number; name: string; rate: number; type: string }>("SELECT * FROM taxes WHERE active = 1 ORDER BY id");
  const outVat = (await get<{ s: number }>(
    `SELECT COALESCE(SUM(jl.credit) - COALESCE(SUM(jl.debit), 0), 0) AS s FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE jl.account_code = '21200' AND j.je_date >= ? AND j.je_date <= ?`, from, to
  ))?.s ?? 0;
  const inVat = await get<{ s: number }>(
    `SELECT COALESCE(SUM(jl.debit) - COALESCE(SUM(jl.credit), 0), 0) AS s FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE jl.account_code = '21200' AND j.je_date >= ? AND j.je_date <= ?`, from, to
  );
  void inVat;
  const vatIn = (await get<{ s: number }>(
    `SELECT COALESCE(SUM(jl.debit) - COALESCE(SUM(jl.credit), 0), 0) AS s FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE jl.account_code = '21210' AND j.je_date >= ? AND j.je_date <= ?`, from, to
  ))?.s ?? 0;
  const pph23 = (await get<{ s: number }>(
    `SELECT COALESCE(SUM(jl.credit) - COALESCE(SUM(jl.debit), 0), 0) AS s FROM journal_lines jl JOIN journals j ON j.id = jl.journal_id
      WHERE jl.account_code = '21300' AND j.je_date >= ? AND j.je_date <= ?`, from, to
  ))?.s ?? 0;

  const invoices = await all<{ id: number; doc_no: string; doc_date: string; brand: string; contact_name: string; subtotal: number; tax_total: number; total: number; status: string }>(
    `SELECT d.id, d.doc_no, d.doc_date, d.brand, COALESCE(c.name,'Umum') AS contact_name, d.subtotal, d.tax_total, d.total, d.status
       FROM documents d LEFT JOIN contacts c ON c.id = d.contact_id
      WHERE d.kind = 'invoice' AND d.doc_date >= ? AND d.doc_date <= ? AND d.status <> 'draft' AND d.status <> 'batal' AND d.tax_total > 0
      ORDER BY d.doc_date`, from, to
  );
  const bills = await all<{ id: number; doc_no: string; doc_date: string; contact_name: string; subtotal: number; tax_total: number; total: number }>(
    `SELECT d.id, d.doc_no, d.doc_date, COALESCE(c.name,'Umum') AS contact_name, d.subtotal, d.tax_total, d.total
       FROM documents d LEFT JOIN contacts c ON c.id = d.contact_id
      WHERE d.kind = 'bill' AND d.doc_date >= ? AND d.doc_date <= ? AND d.status <> 'draft' AND d.status <> 'batal' AND d.tax_total > 0
      ORDER BY d.doc_date`, from, to
  );
  const vatOut = outVat * 1;
  const kurangBayar = Math.max(0, vatOut - vatIn);
  void from; void to;

  return (
    <>
      <PageTop title="Pajak" subtitle="PPN Keluaran, PPN Masukan, dan PPh Pasal 23" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Ringkasan Pajak" desc={`Periode ${ym}. PPN Keluaran berasal dari invoice, PPN Masukan dari faktur pembelian.`} />

        <form className="no-print flex items-center gap-2" action="/keuangan/pajak">
          <label className="label !mb-0">Periode</label>
          <input type="month" name="ym" defaultValue={ym} className="input !w-auto !py-2" />
          <button type="submit" className="btn btn-outline btn-sm">Tampilkan</button>
        </form>

        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="PPN Keluaran" value={formatRp(outVat, { compact: true })} hint="Dari invoice terbit" tone="brand" icon={<Receipt className="h-4 w-4" />} />
          <StatCard label="PPN Masukan" value={formatRp(vatIn, { compact: true })} hint="Dari faktur pembelian" tone="sky" icon={<Receipt className="h-4 w-4" />} />
          <StatCard label="PPN Kurang Bayar" value={formatRp(kurangBayar, { compact: true })} hint="Keluaran − Masukan" tone={kurangBayar > 0 ? "navy" : "green"} icon={<Landmark className="h-4 w-4" />} />
          <StatCard label="PPh 23 Terutang" value={formatRp(pph23, { compact: true })} hint="Pemotongan atas jasa" tone="gold" icon={<BadgePercent className="h-4 w-4" />} />
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <SectionCard title="Faktur Pajak Keluaran (Invoice)" desc={`${invoices.length} invoice dengan PPN`}>
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Tanggal</th><th>No. Invoice</th><th>Pelanggan</th><th>Brand</th><th className="num">DPP</th><th className="num">PPN</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {invoices.map((i) => (
                    <tr key={i.id}>
                      <td className="text-xs">{formatDateShort(i.doc_date)}</td>
                      <td className="font-bold text-[#1f2a44]">{i.doc_no}</td>
                      <td className="max-w-[160px] truncate text-xs">{i.contact_name}</td>
                      <td className="text-xs">{brandLabel(i.brand)}</td>
                      <td className="num text-xs">{formatRp(i.subtotal)}</td>
                      <td className="num text-xs">{formatRp(i.tax_total)}</td>
                      <td className="num font-semibold">{formatRp(i.total)}</td>
                    </tr>
                  ))}
                  {invoices.length === 0 && <tr><td colSpan={7} className="text-center text-xs italic text-[#5f6a7d]">Tidak ada invoice ber-PPN pada periode ini.</td></tr>}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <SectionCard title="Faktur Pajak Masukan (Pembelian)" desc={`${bills.length} faktur pembelian dengan PPN`}>
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Tanggal</th><th>No. Faktur</th><th>Vendor</th><th className="num">DPP</th><th className="num">PPN</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {bills.map((b) => (
                    <tr key={b.id}>
                      <td className="text-xs">{formatDateShort(b.doc_date)}</td>
                      <td className="font-bold text-[#1f2a44]">{b.doc_no}</td>
                      <td className="max-w-[160px] truncate text-xs">{b.contact_name}</td>
                      <td className="num text-xs">{formatRp(b.subtotal)}</td>
                      <td className="num text-xs">{formatRp(b.tax_total)}</td>
                      <td className="num font-semibold">{formatRp(b.total)}</td>
                    </tr>
                  ))}
                  {bills.length === 0 && <tr><td colSpan={6} className="text-center text-xs italic text-[#5f6a7d]">Tidak ada faktur pembelian ber-PPN pada periode ini.</td></tr>}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Daftar tarif pajak aktif" desc="Tarif yang tersedia untuk item dokumen">
          <div className="flex flex-wrap gap-2 p-4">
            {taxes.map((t) => (
              <div key={t.id} className="rounded-xl border border-[#1f2a44]/10 bg-white px-3.5 py-2.5">
                <p className="text-sm font-bold text-[#1f2a44]">{t.name}</p>
                <p className="text-[11px] uppercase tracking-wide text-[#5f6a7d]">{t.type === "ppn" ? "Pajak Pertambahan Nilai" : t.type === "pph" ? "Pajak Penghasilan" : "Bebas pajak"} · {t.rate}%</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </main>
    </>
  );
}
