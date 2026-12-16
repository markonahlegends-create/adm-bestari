# Adm Bestari — Administrasi & Keuangan

Aplikasi web administrasi dan keuangan untuk **Bestari Media Group** — mengelola dua media: **Bestari Kids** (majalah digital seni, sastra, dan budaya anak) dan **Swara Bestari** (majalah digital seni, kebudayaan, dan pemikiran), berbasis di Cilegon, Banten.

Dibangun dengan **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS 4**, dan database **PostgreSQL (Supabase)** melalui pustaka `pg`. Untuk pengembangan lokal tanpa server database, aplikasi otomatis memakai **PGlite** (PostgreSQL WASM) di `data/pglite`.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3000 (bind 0.0.0.0)
# atau produksi
npm run build && npm start
```

### Basis data

- **Produksi / Vercel**: isi env `DATABASE_URL` dengan connection string PostgreSQL Supabase (disarankan pooler Supavisor, port `6543`, user format `nama_role.proyek_ref`). Skema default `adm_bestari` dapat diganti lewat `PG_SCHEMA`. Saat permintaan pertama, aplikasi otomatis membuat skema + seluruh tabel, lalu mengisi data contoh.
- **Lokal / preview** (tanpa `DATABASE_URL`): memakai PGlite di `data/pglite`. Hapus folder tersebut untuk mengulang seed dari nol.
- Backup data tersedia di menu **Pengaturan → Data & Cadangan** (ekspor JSON seluruh tabel).

Variabel lingkungan lain: `AUTH_SECRET` (kunci penandatangan cookie sesi — wajib diisi di produksi).

**Akun bawaan**

| Username | Kata sandi | Peran |
|---|---|---|
| `admin` | `admin123` | Super Admin |
| `keuangan` | `keuangan123` | Admin |

## Modul

| Kelompok | Menu | Isi |
|---|---|---|
| **Penjualan** | Invoice, Penawaran (Quote), Kuitansi, Nota, Surat Jalan | Editor + pratinjau A4 langsung, item dari katalog produk, PPN per item, konversi satu klik (quote→invoice, invoice→kuitansi/surat jalan/nota), pembayaran sebagian/penuh yang otomatis membuat jurnal, cetak/PDF |
| **Pembelian** | Faktur Pembelian, Pesanan Pembelian (PO) | Utang usaha, konversi PO→faktur |
| **Keuangan** | Transaksi Kas & Bank, Bagan Akun (COA), Jurnal Umum, Aset Tetap, Pajak | Double-entry otomatis; COA 5 digit dapat ditambah; jurnal manual seimbang; penyusutan garis lurus; PPN keluaran/masukan & PPh 23 |
| **Laporan** | Laba Rugi, Neraca, Arus Kas, Neraca Saldo, Buku Besar, Piutang, Utang | Perbandingan bulan lalu, umur piutang, cetak/tanda tangan |
| **Administrasi** | Surat-Menyurat, Proposal Penawaran, Media & Slot Iklan, Kontak, Produk | Kop surat dua brand, proposal 5–6 halaman dengan peta slot iklan, CRUD slot/paket/deal/media/poster carousel, kontak & katalog |
| **Pengaturan** | Profil Perusahaan, Profil Brand & Kop, Pengguna, Data & Cadangan | CRUD perusahaan (khusus Super Admin), profil & pratinjau kop, peran pengguna, backup JSON & tutup tahun buku |

## Dua Kop Surat

- **Kop Bestari Kids** — kertas hangat `#fbf7f0`, tinta `#1f2a44`, terracotta `#a63d28`, kunyit `#e3a72f`, daun `#2f6b4a`; tipografi Fraunces + Plus Jakarta Sans; ornamen bunga & segel tiga kelopak.
- **Kop Swara Bestari** — kertas gading `#f4efe4`, tinta `#14120f`, emas `#b08736`/`#d0af62`; tipografi Bodoni Moda + Spectral + Jost; bingkai rambut emas & ornamen belah ketupat.

Keduanya dipakai di surat, invoice, kuitansi, nota, surat jalan, dan proposal — sesuai brand yang dipilih per dokumen.

## Proposal Penawaran & Peta Slot Iklan

Proposal 5–6 halaman A4: sampul, profil media & tahapan kerja, **peta visual penempatan iklan** (wireframe beranda/artikel/galeri Bestari Kids dan beranda/artikel Swara Bestari, dengan slot terpilih disorot), tabel tarif, paket kemitraan, halaman **paket momen** format A–D (hanya bila paket momen ditawarkan), rincian penawaran, ketentuan, dan lembar persetujuan.

## Struktur

```
app/(app)/…        halaman modul (server components)
app/actions/       server actions: documents, finance, letters, admin, auth
components/docs/   Kop, Footer, InvoiceSheet, SuratDocs, ProposalDoc
lib/               db, seed, accounting, queries, format, dates, coa, types
```

## Teknis singkat

- Jurnal berpasangan (`postJournal`) dibuat otomatis untuk invoice, pembayaran, pembelian, transaksi kas, aset, penyusutan, dan tutup buku.
- Stok produk fisik berkurang saat invoice aktif; HPP (`51200`) dicatat sekali per produk via flag `meta.stock_applied`.
- Penomoran dokumen otomatis aman dari bentrok (`INV-2026-0001`, `KWT-…`, `PNW-…`, `SJ-…`, `SRT/2026/0001`, dst.).
