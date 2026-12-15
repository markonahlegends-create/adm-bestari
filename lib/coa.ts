// Bagan Akun Standar (Chart of Accounts) — mengikuti struktur umum akuntansi Kledo
// Kode akun 5 digit dengan kelompok aset/kewajiban/ekuitas/pendapatan/beban.

export interface CoaSeed {
  code: string;
  name: string;
  type: "aset" | "kewajiban" | "ekuitas" | "pendapatan" | "beban";
  normal: "debit" | "kredit";
  group_name: string;
  is_cash?: number;
  opening_balance?: number;
}

export const COA_SEED: CoaSeed[] = [
  // ── ASET LANCAR
  { code: "11010", name: "Kas", type: "aset", normal: "debit", group_name: "Aset Lancar", is_cash: 1, opening_balance: 25_000_000 },
  { code: "11020", name: "Bank BCA", type: "aset", normal: "debit", group_name: "Aset Lancar", is_cash: 1, opening_balance: 85_000_000 },
  { code: "11030", name: "Bank Mandiri", type: "aset", normal: "debit", group_name: "Aset Lancar", is_cash: 1, opening_balance: 40_000_000 },
  { code: "11040", name: "QRIS / Payment Gateway", type: "aset", normal: "debit", group_name: "Aset Lancar", is_cash: 1, opening_balance: 3_500_000 },
  { code: "11200", name: "Piutang Usaha", type: "aset", normal: "debit", group_name: "Aset Lancar", opening_balance: 0 },
  { code: "11300", name: "Persediaan Barang", type: "aset", normal: "debit", group_name: "Aset Lancar", opening_balance: 0 },
  { code: "11400", name: "Sewa Dibayar di Muka", type: "aset", normal: "debit", group_name: "Aset Lancar", opening_balance: 0 },
  // ── ASET TETAP
  { code: "12100", name: "Peralatan Kantor", type: "aset", normal: "debit", group_name: "Aset Tetap", opening_balance: 35_000_000 },
  { code: "12200", name: "Peralatan Studio & Kamera", type: "aset", normal: "debit", group_name: "Aset Tetap", opening_balance: 48_000_000 },
  { code: "12300", name: "Kendaraan Operasional", type: "aset", normal: "debit", group_name: "Aset Tetap", opening_balance: 0 },
  { code: "12900", name: "Akumulasi Penyusutan Aset Tetap", type: "aset", normal: "kredit", group_name: "Aset Tetap", opening_balance: 0 },
  // ── KEWAJIBAN
  { code: "21100", name: "Utang Usaha", type: "kewajiban", normal: "kredit", group_name: "Kewajiban Jangka Pendek", opening_balance: 0 },
  { code: "21200", name: "Utang PPN (Keluaran)", type: "kewajiban", normal: "kredit", group_name: "Kewajiban Jangka Pendek", opening_balance: 0 },
  { code: "21210", name: "PPN Masukan", type: "kewajiban", normal: "debit", group_name: "Kewajiban Jangka Pendek", opening_balance: 0 },
  { code: "21300", name: "PPh Pasal 23 Terutang", type: "kewajiban", normal: "kredit", group_name: "Kewajiban Jangka Pendek", opening_balance: 0 },
  { code: "21400", name: "Pendapatan Diterima di Muka", type: "kewajiban", normal: "kredit", group_name: "Kewajiban Jangka Pendek", opening_balance: 0 },
  { code: "21500", name: "Utang Gaji & Honor", type: "kewajiban", normal: "kredit", group_name: "Kewajiban Jangka Pendek", opening_balance: 0 },
  // ── EKUITAS
  { code: "31100", name: "Modal Pemilik", type: "ekuitas", normal: "kredit", group_name: "Ekuitas", opening_balance: 0 },
  { code: "31200", name: "Laba Ditahan", type: "ekuitas", normal: "kredit", group_name: "Ekuitas", opening_balance: 0 },
  { code: "31300", name: "Prive / Penarikan Pemilik", type: "ekuitas", normal: "debit", group_name: "Ekuitas", opening_balance: 0 },
  // ── PENDAPATAN
  { code: "41100", name: "Pendapatan Iklan Banner & Display", type: "pendapatan", normal: "kredit", group_name: "Pendapatan Usaha" },
  { code: "41200", name: "Pendapatan Paket Kemitraan", type: "pendapatan", normal: "kredit", group_name: "Pendapatan Usaha" },
  { code: "41300", name: "Pendapatan Konten Bersponsor (Native)", type: "pendapatan", normal: "kredit", group_name: "Pendapatan Usaha" },
  { code: "41400", name: "Pendapatan Newsletter & Podcast", type: "pendapatan", normal: "kredit", group_name: "Pendapatan Usaha" },
  { code: "41500", name: "Pendapatan Event & Pelatihan", type: "pendapatan", normal: "kredit", group_name: "Pendapatan Usaha" },
  { code: "41600", name: "Pendapatan Penjualan Buku & Merchandise", type: "pendapatan", normal: "kredit", group_name: "Pendapatan Usaha" },
  { code: "41900", name: "Pendapatan Lain-lain", type: "pendapatan", normal: "kredit", group_name: "Pendapatan Lain" },
  // ── HPP
  { code: "51100", name: "Beban Produksi & Cetak", type: "beban", normal: "debit", group_name: "Harga Pokok Penjualan" },
  { code: "51200", name: "Beban Harga Pokok Penjualan", type: "beban", normal: "debit", group_name: "Harga Pokok Penjualan" },
  // ── BEBAN OPERASIONAL
  { code: "61100", name: "Beban Gaji & Tunjangan", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61200", name: "Beban Honor Penulis & Kontributor", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61300", name: "Beban Sewa Kantor", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61400", name: "Beban Listrik, Internet & Utilitas", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61500", name: "Beban Pemasaran & Promosi", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61600", name: "Beban Jasa Profesional & Konsultan", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61700", name: "Beban Transportasi & Perjalanan", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61800", name: "Beban Perlengkapan & ATK", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "61900", name: "Beban Hosting, Domain & Langganan", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "62100", name: "Beban Penyusutan", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "62200", name: "Beban Administrasi Bank", type: "beban", normal: "debit", group_name: "Beban Operasional" },
  { code: "62900", name: "Beban Lain-lain", type: "beban", normal: "debit", group_name: "Beban Lain-lain" },
];

export const CASH_ACCOUNTS = ["11010", "11020", "11030", "11040"];
export const AR_ACCOUNT = "11200";
export const AP_ACCOUNT = "21100";
export const VAT_OUT_ACCOUNT = "21200";
export const VAT_IN_ACCOUNT = "21210";
export const OPENING_EQUITY = "31100";
export const INVENTORY_ACCOUNT = "11300";
export const COGS_ACCOUNT = "51200";
export const SALES_ACCOUNT = "41100";
export const DEPRECIATION_EXPENSE = "62100";
export const ACC_DEPRECIATION = "12900";

export const ACCOUNT_TYPE_LABEL: Record<string, string> = {
  aset: "Aset",
  kewajiban: "Kewajiban",
  ekuitas: "Ekuitas",
  pendapatan: "Pendapatan",
  beban: "Beban",
};
