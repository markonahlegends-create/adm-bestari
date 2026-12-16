// ─────────────────────────────────────────────────────────────
//  Seed data awal: perusahaan, user super admin, COA, brand,
//  kontak, produk, iklan, dan transaksi contoh yang koheren.
// ─────────────────────────────────────────────────────────────
import { run, get, tx, hashPassword, settingSet, nextNumber, DB_SCHEMA } from "./db";
import { COA_SEED } from "./coa";
import { DEFAULT_BRANDS, BRAND_KEYS } from "./brands";
import {
  computeItemTotals,
  postJournal,
  journalForInvoice,
  journalForPayment,
  journalForTransaction,
  journalForBill,
} from "./accounting";
import { addMonths } from "./dates";
import type { InvoiceItem } from "./types";
import { MOMENT_PACKAGES, MOMENT_PRODUCTS } from "./momentPackages";
import { DEFAULT_POSTERS } from "./posters";

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

export async function runSeed(): Promise<void> {
  const now = new Date();
  const today = iso(now);

  await tx(async () => {
    // ── Perusahaan
    await run(
      `INSERT INTO company (id, name, legal_name, npwp, address, city, province, postal_code, phone, email, website, founded,
        director_name, director_title, bank_name, bank_account, bank_holder, npwp_address, default_tax_rate,
        invoice_prefix, receipt_prefix, letter_prefix, quote_prefix, delivery_prefix, notes, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      "Bestari Media Group",
      "Bestari Media Group — Penerbitan Digital & Kreasi",
      "",
      "Jl. Jenderal Sudirman No. 12, Cilegon",
      "Cilegon",
      "Banten",
      "42411",
      "+62 819-4993-5400",
      "alvarendrakusumah1804@gmail.com",
      "https://bestari-kids.vercel.app",
      "2026",
      "Indra Kusumah",
      "Direktur Utama",
      "Bank BCA",
      "1234567890",
      "Bestari Media Group",
      "",
      11,
      "INV",
      "KWT",
      "SRT",
      "PNW",
      "SJ",
      "Pengelola majalah digital Bestari Kids dan Swara Bestari.",
      now.toISOString()
    );

    // ── User super admin
    const adminPass = process.env.ADMIN_PASSWORD || "admin123";
    await run(
      `INSERT INTO users (username, password_hash, name, email, role, active, created_at)
       VALUES (?, ?, ?, ?, 'super_admin', 1, ?) ON CONFLICT (username) DO NOTHING`,
      "admin",
      hashPassword(adminPass),
      "Super Admin",
      "admin@bestarimedia.id",
      now.toISOString()
    );
    await run(
      `INSERT INTO users (username, password_hash, name, email, role, active, created_at)
       VALUES (?, ?, ?, ?, 'admin', 1, ?) ON CONFLICT (username) DO NOTHING`,
      "keuangan",
      hashPassword("keuangan123"),
      "Admin Keuangan",
      "keuangan@bestarimedia.id",
      now.toISOString()
    );

    // ── Brand
    for (const key of BRAND_KEYS) {
      const b = DEFAULT_BRANDS[key];
      await run("INSERT INTO brands (key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data", key, JSON.stringify(b));
    }

    // ── COA
    for (const a of COA_SEED) {
      await run(
        `INSERT INTO accounts (code, name, type, normal, group_name, is_cash, opening_balance, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1) ON CONFLICT (code) DO NOTHING`,
        a.code,
        a.name,
        a.type,
        a.normal,
        a.group_name,
        a.is_cash ?? 0,
        a.opening_balance ?? 0
      );
    }

    // ── Pajak
    const taxes = [
      { name: "PPN 11%", rate: 11, type: "ppn" },
      { name: "PPN 12%", rate: 12, type: "ppn" },
      { name: "PPh 23 (2%)", rate: 2, type: "pph" },
      { name: "Tanpa Pajak", rate: 0, type: "none" },
    ];
    for (const t of taxes) await run("INSERT INTO taxes (name, rate, type) VALUES (?, ?, ?)", t.name, t.rate, t.type);

    // ── Kontak
    const contacts = [
      { code: "CUS-001", name: "PT Cilegon Enggih Kreatif", type: "customer", company: "PT Cilegon Enggih Kreatif", email: "halo@cilegonenggih.id", phone: "+62 812-1111-2222", addr: "Cilegon", city: "Cilegon" },
      { code: "CUS-002", name: "Studio Seni Nusantara", type: "customer", company: "Studio Seni Nusantara", email: "studio@seninusantara.id", phone: "+62 813-3333-4444", addr: "Serang", city: "Serang" },
      { code: "CUS-003", name: "Percetakan SOBNet", type: "both", company: "Percetakan SOBNet", email: "sobnet@cetak.id", phone: "+62 819-2715-7103", addr: "Cilegon", city: "Cilegon" },
      { code: "CUS-004", name: "Fadil Labs", type: "customer", company: "Fadil Labs", email: "halo@fadillabs.id", phone: "+62 815-5555-6666", addr: "Tangerang", city: "Tangerang" },
      { code: "CUS-005", name: "Nur Irwantoro, M.Pd.", type: "customer", company: "DPC Partai Gerindra Kota Cilegon", email: "nur.irwantoro@contoh.id", phone: "+62 817-7777-8888", addr: "Cilegon", city: "Cilegon" },
      { code: "CUS-006", name: "Koperasi Sekolah Cilegon", type: "customer", company: "Koperasi Sekolah Cilegon", email: "koperasi@sekolahcilegon.id", phone: "+62 818-9999-0000", addr: "Cilegon", city: "Cilegon" },
      { code: "VEN-001", name: "CV Kertas Nusantara", type: "vendor", company: "CV Kertas Nusantara", email: "penjualan@kertasnusantara.id", phone: "+62 811-2222-3333", addr: "Jakarta", city: "Jakarta" },
      { code: "VEN-002", name: "PT Server Nusantara", type: "vendor", company: "PT Server Nusantara", email: "billing@servernusantara.id", phone: "+62 814-4444-5555", addr: "Jakarta", city: "Jakarta" },
    ];
    for (const c of contacts) {
      await run(
        "INSERT INTO contacts (code, name, type, company_name, email, phone, address, city, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?)",
        c.code, c.name, c.type, c.company, c.email, c.phone, c.addr, c.city, now.toISOString()
      );
    }
    const contactId = async (name: string) => (await get<{ id: number }>("SELECT id FROM contacts WHERE name = ?", name))?.id ?? null;

    // ── Produk / Jasa
    const products = [
      { sku: "IKL-BK-01", name: "Iklan Banner Beranda Bestari Kids 1200×300", cat: "jasa", unit: "bulan", price: 1_500_000, cost: 0, stock: 0 },
      { sku: "IKL-BK-02", name: "Iklan Sidebar Bestari Kids 600×600", cat: "jasa", unit: "bulan", price: 900_000, cost: 0, stock: 0 },
      { sku: "IKL-SB-01", name: "Iklan Billboard Swara Bestari 970×250", cat: "jasa", unit: "bulan", price: 1_000_000, cost: 0, stock: 0 },
      { sku: "IKL-SB-02", name: "Iklan Half Page Swara Bestari 300×600", cat: "jasa", unit: "bulan", price: 650_000, cost: 0, stock: 0 },
      { sku: "PKT-SB-LEN", name: "Paket Kemitraan Lentera (Swara Bestari)", cat: "jasa", unit: "paket", price: 2_500_000, cost: 0, stock: 0 },
      { sku: "PKT-SB-CAN", name: "Paket Kemitraan Candra (Swara Bestari)", cat: "jasa", unit: "paket", price: 4_000_000, cost: 0, stock: 0 },
      { sku: "PKT-SB-BES", name: "Paket Kemitraan Bestari (Swara Bestari)", cat: "jasa", unit: "paket", price: 7_000_000, cost: 0, stock: 0 },
      { sku: "NTV-SB-01", name: "Konten Bersponsor “Mata Surat”", cat: "jasa", unit: "artikel", price: 1_750_000, cost: 0, stock: 0 },
      { sku: "EVT-BK-01", name: "Lokakarya Seni & Menulis Bestari Kids", cat: "jasa", unit: "kelas", price: 2_000_000, cost: 0, stock: 0 },
      { sku: "BUK-BK-01", name: "Buku Antologi Karya Anak — Cetak", cat: "produk", unit: "buku", price: 85_000, cost: 45_000, stock: 120 },
      { sku: "MER-BK-01", name: "Totebag Bestari Kids", cat: "produk", unit: "pcs", price: 75_000, cost: 38_000, stock: 60 },
      { sku: "KRT-BK-01", name: "Kartu Ucapan Ilustrasi Anak (paket 5)", cat: "produk", unit: "paket", price: 40_000, cost: 18_000, stock: 80 },
    ];
    for (const p of products) {
      await run(
        "INSERT INTO products (sku, name, category, unit, price, cost, stock, min_stock, taxable, description, active) VALUES (?, ?, ?, ?, ?, ?, ?, 5, 1, '', 1)",
        p.sku, p.name, p.cat, p.unit, p.price, p.cost, p.stock
      );
    }
    const productId = async (sku: string) => (await get<{ id: number }>("SELECT id FROM products WHERE sku = ?", sku))?.id ?? null;

    // ── Media / Ledger
    await run(
      "INSERT INTO ledgers (brand, name, publisher, frequency, circulation, readers, audience_note, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)",
      "bestari-kids", "Bestari Kids", "Redaksi Bestari Kids", "Harian (daring)", 5000, 12000,
      "Majalah digital seni, sastra, dan budaya anak; 10 rubrik; pembaca utama siswa, guru, dan orang tua di Banten dan Jabodetabek.", now.toISOString()
    );
    await run(
      "INSERT INTO ledgers (brand, name, publisher, frequency, circulation, readers, audience_note, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)",
      "swara-bestari", "Swara Bestari", "Redaksi Swara Bestari", "Harian (daring)", 3000, 8500,
      "Majalah digital seni, kebudayaan, dan pemikiran; 6 rubrik; pembaca dewasa, pegiat budaya, akademisi, dan komunitas di Banten.", now.toISOString()
    );

    // ── Slot iklan
    const slots: [string, string, string, string, string, number, number, number, string][] = [
      ["bestari-kids", "home_lead", "Beranda · setelah hero", "Beranda", "1200 × 300", 1200, 300, 1_500_000, "Slot horizontal utama di bawah hero beranda."],
      ["bestari-kids", "home_sidebar", "Beranda · sidebar", "Beranda", "600 × 600", 600, 600, 900_000, "Kotak besar di sidebar magazine."],
      ["bestari-kids", "home_latest", "Beranda · setelah karya terbaru", "Beranda", "1200 × 300", 1200, 300, 1_200_000, "Di bawah grid karya terbaru."],
      ["bestari-kids", "gallery_top", "Galeri · sebelum daftar karya", "Galeri", "1200 × 300", 1200, 300, 1_100_000, "Di atas daftar karya pada halaman /karya."],
      ["bestari-kids", "gallery_sidebar", "Galeri · sidebar", "Galeri", "600 × 600", 600, 600, 800_000, "Sidebar galeri (berpindah di ponsel)."],
      ["bestari-kids", "work_top", "Karya peserta · pembuka", "Karya", "1000 × 400", 1000, 400, 1_000_000, "Pembuka halaman karya peserta."],
      ["bestari-kids", "work_end", "Karya peserta · sebelum interaksi", "Karya", "1000 × 400", 1000, 400, 900_000, "Sebelum kolom interaksi/apresiasi."],
      ["bestari-kids", "editorial_middle", "Artikel CMS · tengah", "Artikel", "1000 × 400", 1000, 400, 1_000_000, "Di tengah badan artikel."],
      ["bestari-kids", "sponsor_logos", "Logo sponsor · beranda & artikel", "Logo", "480 × 200", 480, 200, 500_000, "Lajur mitra & sponsor, logo tanpa materi promosi."],
      ["bestari-kids", "editorial_end", "Artikel CMS · akhir", "Artikel", "1200 × 300", 1200, 300, 950_000, "Di akhir artikel."],
      ["swara-bestari", "billboard", "Billboard · di bawah masthead beranda", "Beranda", "970 × 250", 970, 250, 1_000_000, "Slot premium, di atas lipatan. Impresi tertinggi seluruh situs."],
      ["swara-bestari", "leaderboard", "Leaderboard · di antara blok artikel", "Artikel", "728 × 90", 728, 90, 700_000, "Letak selebar kolom isi, di antara dua blok artikel."],
      ["swara-bestari", "halfpage", "Half page · sidebar sticky", "Sidebar", "300 × 600", 300, 600, 650_000, "Sticky sidebar desktop."],
      ["swara-bestari", "square", "Square · sidebar & dalam artikel", "Sidebar & Artikel", "300 × 250", 300, 250, 450_000, "Modular, tersedia di sidebar dan dalam artikel."],
      ["swara-bestari", "strip", "Strip · sebelum footer", "Footer", "970 × 90", 970, 90, 400_000, "Bilah horizontal sebelum footer."],
      ["swara-bestari", "skyscraper", "Skyscraper · halaman artikel", "Artikel", "160 × 600", 160, 600, 500_000, "Menara sempit di sisi kanan halaman artikel."],
      ["swara-bestari", "native", "Native “Mata Surat”", "Feed editorial", "Native / 100%", 0, 0, 1_750_000, "Ditulis tim redaksi, disetujui mitra. Berlabel “Mata Surat”."],
      ["swara-bestari", "compact", "Compact Card · grid kanal", "Grid kanal", "320 × 220", 320, 220, 300_000, "Kartu dalam grid kanal, menyatu dengan tata letak editorial."],
      ["swara-bestari", "newsletter", "Newsletter · Surat Swara (email)", "Newsletter", "600 × 200", 600, 200, 850_000, "Slot di surat kabar email Surat Swara."],
      ["swara-bestari", "poster_carousel", "Poster · carousel beranda (setelah Kronik)", "Beranda", "928 × 1009", 928, 1009, 0, "Carousel iklan poster di beranda Swara Bestari, setelah bagian Kronik. Gambar tampil utuh (rasio ±0,92:1); tarif fleksibel per kesepakatan (hubungi tim iklan), belum termasuk harga baku."],
    ];
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      await run(
        "INSERT INTO ad_slots (brand, code, name, placement, size, width, height, rate, unit, active, sort, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '/ bulan', 1, ?, ?)",
        sl[0], sl[1], sl[2], sl[3], sl[4], sl[5], sl[6], sl[7], i + 1, sl[8]
      );
    }

    // ── Paket kemitraan
    const packages: { brand: string; name: string; tier: string; price: number; period: string; desc: string; items: string[]; featured: number; sort: number }[] = [
      {
        brand: "swara-bestari", name: "Lentera", tier: "Jalur Awal", price: 2_500_000, period: "/ bulan",
        desc: "Untuk merek yang ingin mulai hadir di lingkungan pembaca humaniora.",
        items: ["2× slot square 300×250", "1× kartu compact di grid kanal", "Laporan impresi bulanan", "Optimasi penempatan oleh tim kami"], featured: 0, sort: 1,
      },
      {
        brand: "swara-bestari", name: "Candra", tier: "Paling Diminati", price: 4_000_000, period: "/ bulan",
        desc: "Paket seimbang untuk kampanye citra merek berdurasi satu bulan.",
        items: ["1× billboard 970×250 di beranda", "1× half page sticky sidebar", "1× native “Mata Surat” terkurasi", "Newsletter takeover (1 edisi)", "Laporan mingguan + analisis audiens"], featured: 1, sort: 2,
      },
      {
        brand: "swara-bestari", name: "Bestari", tier: "Kemitraan", price: 7_000_000, period: "/ kuartal",
        desc: "Kemitraan editorial penuh: hadir dalam percakapan, bukan sekadar menyela.",
        items: ["Semua format iklan display", "3× native “Mata Surat” + produksi foto", "1× percakapan/diskursus bersama mitra", "4× takeover newsletter", "Sponsor rubrik eksklusif", "Laporan audiens mendalam (dashboard)"], featured: 0, sort: 3,
      },
      {
        brand: "bestari-kids", name: "Sahabat Karya", tier: "Paket Dasar", price: 1_500_000, period: "/ bulan",
        desc: "Untuk brand yang ingin mendukung ruang karya anak dan hadir di beranda.",
        items: ["1× banner beranda 1200×300", "1× sidebar 600×600", "Logo di lajur mitra & sponsor", "Laporan tayang bulanan"], featured: 0, sort: 1,
      },
      {
        brand: "bestari-kids", name: "Ruang Cerita", tier: "Paling Diminati", price: 3_500_000, period: "/ bulan",
        desc: "Paket kolaborasi untuk kampanye literasi & seni bersama Bestari Kids.",
        items: ["2× banner 1200×300 (beranda & galeri)", "1× artikel CMS tengah 1000×400", "Logo sponsor beranda & artikel", "1× kelas/lokakarya seni bersama redaksi", "Laporan tayang mingguan"], featured: 1, sort: 2,
      },
      {
        brand: "bestari-kids", name: "Pendiri Literasi", tier: "Kemitraan", price: 6_000_000, period: "/ kuartal",
        desc: "Kemitraan program literasi dan event bersama Bestari Kids.",
        items: ["Semua penempatan banner", "Artikel sponsor berlabel", "Penyelenggaraan event/lomba kreatif", "Sponsor rubrik eksklusif", "Laporan mendalam + dokumentasi"], featured: 0, sort: 3,
      },
    ];
    for (const p of packages) {
      await run(
        "INSERT INTO packages (brand, name, tier, price, period, description, items, featured, active, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)",
        p.brand, p.name, p.tier, p.price, p.period, p.desc, JSON.stringify(p.items), p.featured, p.sort
      );
    }
    // ── Paket momen / musiman (termasuk PAKET IKLAN 3 IN 1)
    for (const m of MOMENT_PACKAGES) {
      await run(
        "INSERT INTO packages (brand, name, tier, price, period, description, items, featured, active, sort, moment_detail) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)",
        m.brand, m.name, m.tier, m.price, m.period, m.description, JSON.stringify(m.items), m.sort, JSON.stringify(m.detail)
      );
    }
    // Produk layanan untuk paket iklan 3 in 1
    for (const mp of MOMENT_PRODUCTS) {
      await run(
        "INSERT INTO products (sku, name, category, unit, price, cost, stock, min_stock, taxable, description, active) SELECT ?, ?, 'jasa', ?, ?, 0, 0, 0, 0, ?, 1 WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = ?)",
        mp.sku, mp.name, mp.unit, mp.price, mp.description, mp.sku
      );
    }

    // ── Transaksi & jurnal contoh yang koheren
    await seedTransactions(now, today, contactId, productId);

    // ── Saldo pembukaan: kas, bank, persediaan, aset — penyeimbang Modal Pemilik
    await setOpeningBalances();

    await settingSet("seeded", "1");
  });
}

// Saldo pembukaan yang selalu seimbang (debit = kredit)
export async function setOpeningBalances(): Promise<void> {
  const openings: Record<string, number> = {
    "11010": 25_000_000,   // Kas
    "11020": 185_000_000,  // Bank BCA
    "11030": 90_000_000,   // Bank Mandiri
    "11040": 6_500_000,    // QRIS
    "12100": 33_000_000,   // Peralatan Kantor (sisa nilai buku)
    "12200": 36_000_000,   // Peralatan Studio (sisa nilai buku)
  };
  // Persediaan awal = nilai stok produk saat ini
  const invValue = (await get<{ s: number }>(
    "SELECT COALESCE(SUM(stock * cost), 0) AS s FROM products WHERE category = 'produk'"
  ))?.s ?? 0;
  openings["11300"] = Math.round(invValue);
  await run("UPDATE accounts SET opening_balance = 0");
  for (const [code, val] of Object.entries(openings)) {
    await run("UPDATE accounts SET opening_balance = ? WHERE code = ?", val, code);
  }
  const totalDebit = Object.values(openings).reduce((s, v) => s + v, 0);
  await run("UPDATE accounts SET opening_balance = ? WHERE code = '31100'", totalDebit);
}

async function seedTransactions(
  now: Date,
  today: string,
  contactId: (name: string) => Promise<number | null>,
  productId: (sku: string) => Promise<number | null>
): Promise<void> {
  const day = (monthsAgo: number, d: number) => {
    const dt = new Date(now.getFullYear(), now.getMonth() - monthsAgo, d);
    return iso(dt);
  };

  // ── Invoice contoh
  const invoices: {
    contact: string;
    brand: string;
    date: string;
    due: string;
    status: string;
    items: InvoiceItem[];
    title: string;
    paid?: { date: string; amount: number; account: string; method: string }[];
  }[] = [
    {
      contact: "PT Cilegon Enggih Kreatif", brand: "swara-bestari", date: day(3, 5), due: day(3, 5), status: "terkirim",
      title: "Penempatan Billboard & Square — Kampanye Akhir Tahun",
      items: [
        { description: "Iklan Billboard Swara Bestari 970×250 — 1 bulan", qty: 1, unit: "bulan", price: 1_000_000, discount: 0, tax_rate: 11, product_id: await productId("IKL-SB-01"), account_code: "41100" },
        { description: "Iklan Square 300×250 — sidebar & dalam artikel", qty: 2, unit: "bulan", price: 450_000, discount: 0, tax_rate: 11, product_id: null, account_code: "41100" },
      ],
      paid: [{ date: day(3, 12), amount: 2_109_000, account: "11020", method: "Transfer Bank" }],
    },
    {
      contact: "Studio Seni Nusantara", brand: "bestari-kids", date: day(2, 8), due: day(2, 8), status: "terkirim",
      title: "Paket Ruang Cerita — Kolaborasi Literasi & Seni",
      items: [
        { description: "Paket Ruang Cerita (Bestari Kids) — 1 bulan", qty: 1, unit: "paket", price: 3_500_000, discount: 0, tax_rate: 11, product_id: null, account_code: "41200" },
      ],
      paid: [],
    },
    {
      contact: "Fadil Labs", brand: "swara-bestari", date: day(2, 15), due: day(2, 15), status: "terkirim",
      title: "Paket Kemitraan Candra — Kampanye Citra Merek",
      items: [
        { description: "Paket Kemitraan Candra (Swara Bestari) — 1 bulan", qty: 1, unit: "paket", price: 4_000_000, discount: 0, tax_rate: 11, product_id: await productId("PKT-SB-CAN"), account_code: "41200" },
      ],
      paid: [{ date: day(2, 20), amount: 2_220_000, account: "11020", method: "Transfer Bank" }],
    },
    {
      contact: "Percetakan SOBNet", brand: "bestari-kids", date: day(1, 6), due: day(1, 6), status: "terkirim",
      title: "Iklan Banner Beranda & Galeri Bestari Kids",
      items: [
        { description: "Iklan Banner Beranda Bestari Kids 1200×300", qty: 1, unit: "bulan", price: 1_500_000, discount: 0, tax_rate: 11, product_id: await productId("IKL-BK-01"), account_code: "41100" },
        { description: "Iklan Sidebar Bestari Kids 600×600", qty: 1, unit: "bulan", price: 900_000, discount: 0, tax_rate: 11, product_id: await productId("IKL-BK-02"), account_code: "41100" },
      ],
      paid: [{ date: day(1, 10), amount: 2_664_000, account: "11020", method: "Transfer Bank" }],
    },
    {
      contact: "Nur Irwantoro, M.Pd.", brand: "swara-bestari", date: day(1, 18), due: day(0, 2), status: "terkirim",
      title: "Poster Mitra Ruang Iklan — Swara Bestari",
      items: [
        { description: "Iklan Half Page 300×600 — sidebar sticky (1 bulan)", qty: 1, unit: "bulan", price: 650_000, discount: 0, tax_rate: 11, product_id: await productId("IKL-SB-02"), account_code: "41100" },
        { description: "Iklan Leaderboard 728×90 — di antara blok artikel", qty: 1, unit: "bulan", price: 700_000, discount: 0, tax_rate: 11, product_id: null, account_code: "41100" },
      ],
      paid: [],
    },
    {
      contact: "Koperasi Sekolah Cilegon", brand: "bestari-kids", date: day(0, 3), due: day(0, 3), status: "terkirim",
      title: "Penjualan Buku Antologi & Merchandise Bestari Kids",
      items: [
        { description: "Buku Antologi Karya Anak — Cetak", qty: 20, unit: "buku", price: 85_000, discount: 0, tax_rate: 11, product_id: await productId("BUK-BK-01"), account_code: "41600" },
        { description: "Totebag Bestari Kids", qty: 10, unit: "pcs", price: 75_000, discount: 0, tax_rate: 11, product_id: await productId("MER-BK-01"), account_code: "41600" },
        { description: "Kartu Ucapan Ilustrasi Anak (paket 5)", qty: 5, unit: "paket", price: 40_000, discount: 0, tax_rate: 11, product_id: await productId("KRT-BK-01"), account_code: "41600" },
      ],
      paid: [],
    },
  ];

  for (const inv of invoices) {
    const totals = computeItemTotals(inv.items);
    const docNo = `INV-${inv.date.slice(0, 4)}-${await nextNumber("INV", 4)}`;
    const res = await run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, created_at, updated_at)
       VALUES ('invoice', ?, ?, ?, ?, 'terkirim', ?, ?, ?, '', ?, ?, ?, ?, ?, 0, ?, ?, '{}', ?, ?)`,
      docNo, inv.brand, inv.date, inv.due, await contactId(inv.contact), inv.title, inv.title, JSON.stringify(inv.items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total,
      "Pembayaran ditransfer ke rekening resmi redaksi. Cantumkan nomor invoice pada berita transfer.",
      "Pembayaran paling lambat 14 hari setelah invoice diterima. Harga belum termasuk PPN bila berlaku.",
      new Date().toISOString(), new Date().toISOString()
    );
    const docId = res.lastInsertRowid;
    await journalForInvoice({ id: docId, doc_no: docNo, doc_date: inv.date, total: totals.total, tax_total: totals.tax_total, items: inv.items, brand: inv.brand });

    // Kurangi stok & catat HPP untuk produk fisik
    for (const it of inv.items) {
      if (!it.product_id) continue;
      const prod = await get<{ category: string; cost: number; name: string; id: number }>(
        "SELECT id, category, cost, name FROM products WHERE id = ?",
        it.product_id
      );
      if (!prod || prod.category !== "produk") continue;
      await run("UPDATE products SET stock = stock - ? WHERE id = ?", it.qty, prod.id);
      if (prod.cost > 0) {
        await postJournal({
          je_date: inv.date,
          memo: `HPP penjualan ${docNo} — ${prod.name}`,
          ref: docNo,
          source: "cogs",
          source_id: docId * 100 + prod.id,
          lines: [
            { account_code: "51200", debit: prod.cost * it.qty, memo: "Harga pokok penjualan" },
            { account_code: "11300", credit: prod.cost * it.qty, memo: "Persediaan barang" },
          ],
        });
      }
    }

    if (inv.paid) {
      for (const p of inv.paid) {
        const pr = await run(
          "INSERT INTO payments (document_id, brand, pay_date, amount, method, account_code, reference, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?)",
          docId, inv.brand, p.date, p.amount, p.method, p.account, `TRX-${p.date.replace(/-/g, "")}`, new Date().toISOString()
        );
        await run("UPDATE documents SET paid = paid + ? WHERE id = ?", p.amount, docId);
        await journalForPayment({ id: pr.lastInsertRowid, document_id: docId, pay_date: p.date, amount: p.amount, account_code: p.account, method: p.method });
      }
      const d = await get<{ paid: number; total: number }>("SELECT paid, total FROM documents WHERE id = ?", docId);
      if (d) {
        const st = d.paid + 0.5 >= d.total ? "lunas" : d.paid > 0 ? "sebagian" : "terkirim";
        await run("UPDATE documents SET status = ? WHERE id = ?", st, docId);
      }
    }
  }

  // ── Faktur pembelian contoh
  const bills = [
    {
      contact: "CV Kertas Nusantara", brand: "bestari-kids", date: day(2, 3), title: "Pembelian Kertas & Bahan Cetak Buku Antologi",
      items: [{ description: "Kertas book paper 80gsm & bahan cetak", qty: 1, unit: "lot", price: 4_500_000, discount: 0, tax_rate: 11, account_code: "51100" }],
    },
    {
      contact: "PT Server Nusantara", brand: "swara-bestari", date: day(1, 2), title: "Langganan Hosting & CDN 1 Tahun",
      items: [{ description: "Hosting + CDN tahunan", qty: 1, unit: "tahun", price: 3_600_000, discount: 0, tax_rate: 11, account_code: "61900" }],
    },
  ];
  for (const b of bills) {
    const totals = computeItemTotals(b.items);
    const docNo = `BILL-${b.date.slice(0, 4)}-${await nextNumber("BILL", 4)}`;
    const r = await run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, created_at, updated_at)
       VALUES ('bill', ?, ?, ?, ?, 'terkirim', ?, ?, ?, '', ?, ?, ?, ?, ?, 0, '', '', '{}', ?, ?)`,
      docNo, b.brand, b.date, b.date, await contactId(b.contact), b.title, b.title, JSON.stringify(b.items),
      totals.subtotal, totals.discount_total, totals.tax_total, totals.total, new Date().toISOString(), new Date().toISOString()
    );
    await journalForBill({ id: r.lastInsertRowid, doc_no: docNo, doc_date: b.date, total: totals.total, tax_total: totals.tax_total, items: b.items });
  }

  // ── Transaksi kas: beban bulanan
  const expenses: { monthsAgo: number; day: number; brand: string; category: string; amount: number; desc: string; acct: string }[] = [];
  for (let m = 3; m >= 0; m--) {
    expenses.push({ monthsAgo: m, day: 2, brand: "all", category: "61300", amount: 3_500_000, desc: "Sewa kantor bulanan", acct: "11020" });
    expenses.push({ monthsAgo: m, day: 3, brand: "all", category: "61100", amount: 8_500_000, desc: "Gaji redaksi & staf", acct: "11020" });
    expenses.push({ monthsAgo: m, day: 4, brand: "all", category: "61400", amount: 850_000, desc: "Listrik & internet kantor", acct: "11020" });
    expenses.push({ monthsAgo: m, day: 8, brand: "swara-bestari", category: "61200", amount: 1_250_000, desc: "Honor penulis & esais", acct: "11030" });
    expenses.push({ monthsAgo: m, day: 10, brand: "bestari-kids", category: "61200", amount: 900_000, desc: "Honor kontributor & ilustrator anak", acct: "11030" });
    expenses.push({ monthsAgo: m, day: 12, brand: "swara-bestari", category: "61500", amount: 600_000, desc: "Promosi media sosial", acct: "11020" });
    expenses.push({ monthsAgo: m, day: 15, brand: "all", category: "62200", amount: 50_000, desc: "Biaya administrasi bank", acct: "11020" });
    expenses.push({ monthsAgo: m, day: 18, brand: "all", category: "61800", amount: 320_000, desc: "Perlengkapan & ATK redaksi", acct: "11010" });
  }
  for (const e of expenses) {
    const date = day(e.monthsAgo, Math.min(e.day, 28));
    if (date > today) continue;
    const trxNo = `TRX-${date.slice(0, 4)}-${await nextNumber("TRX", 4)}`;
    const r = await run(
      "INSERT INTO transactions (kind, trx_no, trx_date, brand, contact_id, category, account_code, amount, payment_method, reference, description, created_at) VALUES ('expense', ?, ?, ?, NULL, ?, ?, ?, ?, '', ?, ?)",
      trxNo, date, e.brand === "all" ? "" : e.brand, e.category, e.acct, e.amount, "Transfer Bank", e.desc, new Date().toISOString()
    );
    await journalForTransaction({ id: r.lastInsertRowid, kind: "expense", trx_no: trxNo, trx_date: date, account_code: e.acct, category: e.category, amount: e.amount, description: e.desc });
  }
  // Pendapatan lain: event & penjualan langsung
  const incomes: { monthsAgo: number; day: number; brand: string; category: string; amount: number; desc: string; acct: string }[] = [
    { monthsAgo: 2, day: 22, brand: "bestari-kids", category: "41500", amount: 2_500_000, desc: "Lokakarya menulis sekolah", acct: "11010" },
    { monthsAgo: 1, day: 20, brand: "bestari-kids", category: "41600", amount: 1_150_000, desc: "Penjualan buku di bazar sekolah", acct: "11040" },
    { monthsAgo: 0, day: 5, brand: "swara-bestari", category: "41400", amount: 850_000, desc: "Sponsor Surat Swara edisi 12", acct: "11040" },
  ];
  for (const i of incomes) {
    const date = day(i.monthsAgo, i.day);
    if (date > today) continue;
    const trxNo = `TRX-${date.slice(0, 4)}-${await nextNumber("TRX", 4)}`;
    const r = await run(
      "INSERT INTO transactions (kind, trx_no, trx_date, brand, contact_id, category, account_code, amount, payment_method, reference, description, created_at) VALUES ('income', ?, ?, ?, NULL, ?, ?, ?, ?, '', ?, ?)",
      trxNo, date, i.brand, i.category, i.acct, i.amount, "Transfer Bank", i.desc, new Date().toISOString()
    );
    await journalForTransaction({ id: r.lastInsertRowid, kind: "income", trx_no: trxNo, trx_date: date, account_code: i.acct, category: i.category, amount: i.amount, description: i.desc });
  }

  // ── Aset tetap (perolehan; saldo pembukaan aset sudah mencakup nilai buku berjalan)
  const assets = [
    { name: "Kamera Mirrorless Sony A7 IV + Lensa", category: "Peralatan Studio & Kamera", date: day(6, 10), cost: 36_000_000, salvage: 3_000_000, life: 48, acct: "12200" },
    { name: "Laptop Redaksi (2 unit)", category: "Peralatan Kantor", date: day(6, 10), cost: 24_000_000, salvage: 2_000_000, life: 36, acct: "12100" },
    { name: "Meja & Kursi Rapat Redaksi", category: "Peralatan Kantor", date: day(4, 5), cost: 9_000_000, salvage: 500_000, life: 60, acct: "12100" },
  ];
  for (const a of assets) {
    await run(
      "INSERT INTO assets (name, category, purchase_date, cost, salvage, life_months, account_code, notes, dep_months, active) VALUES (?, ?, ?, ?, ?, ?, ?, '', 0, 1)",
      a.name, a.category, a.date, a.cost, a.salvage, a.life, a.acct
    );
  }

  // ── Surat contoh
  const letters = [
    {
      no: "SRT-2026-0001", brand: "bestari-kids", date: day(1, 10), type: "surat_resmi",
      recipient: "Kepala Dinas Pendidikan Kota Cilegon", recipient_address: "Jl. Jenderal Sudirman, Cilegon",
      subject: "Permohonan Kerja Sama Program Literasi Sekolah",
      body: `Dengan hormat,\n\nBersama surat ini, Redaksi Bestari Kids menyampaikan maksud untuk mengadakan kerja sama program literasi dan seni bagi siswa sekolah dasar di lingkungan Kota Cilegon. Program yang kami usulkan mencakup lokakarya menulis kreatif, kelas menggambar, serta penerbitan antologi karya siswa.\n\nKami berharap dapat melakukan pembicaraan lebih lanjut mengenai ruang lingkup, jadwal, dan mekanisme kegiatan. Atas perhatian dan kerja sama Bapak/Ibu, kami sampaikan terima kasih.`,
    },
    {
      no: "SRT-2026-0002", brand: "swara-bestari", date: day(0, 2), type: "penawaran",
      recipient: "Pimpinan PT Cilegon Enggih Kreatif", recipient_address: "Cilegon, Banten",
      subject: "Penawaran Paket Kemitraan Media Swara Bestari",
      body: `Dengan hormat,\n\nSehubungan dengan rencana kampanye citra merek Bapak/Ibu, kami menawarkan paket kemitraan media pada Swara Bestari, majalah digital seni, kebudayaan, dan pemikiran. Paket Candra mencakup billboard 970×250 di beranda, half page sticky sidebar, satu konten native “Mata Surat”, newsletter takeover, serta laporan audiens mingguan.\n\nKami berharap dapat berdiskusi lebih lanjut guna menyesuaikan penempatan dengan kebutuhan kampanye Bapak/Ibu.`,
    },
  ];
  for (const l of letters) {
    await run(
      "INSERT INTO letters (letter_no, brand, letter_date, type, recipient, recipient_address, subject, body, meta, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?)",
      l.no, l.brand, l.date, l.type, l.recipient, l.recipient_address, l.subject, l.body, new Date().toISOString(), new Date().toISOString()
    );
  }

  // ── Deal iklan contoh
  await run(
    "INSERT INTO ad_deals (deal_no, brand, contact_id, package_id, slot_ids, title, start_date, end_date, value, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)",
    "DEAL-2026-0001", "swara-bestari", await contactId("Fadil Labs"),
    (await get<{ id: number }>("SELECT id FROM packages WHERE brand = 'swara-bestari' AND name = 'Candra'"))?.id ?? null,
    "[]", "Kampanye Citra Merek Fadil Labs — Paket Candra", day(2, 15), addMonths(day(2, 15), 1), 4_440_000, "berjalan", new Date().toISOString()
  );
  await run(
    "INSERT INTO ad_deals (deal_no, brand, contact_id, package_id, slot_ids, title, start_date, end_date, value, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)",
    "DEAL-2026-0002", "bestari-kids", await contactId("Studio Seni Nusantara"),
    (await get<{ id: number }>("SELECT id FROM packages WHERE brand = 'bestari-kids' AND name = 'Ruang Cerita'"))?.id ?? null,
    "[]", "Paket Ruang Cerita — Studio Seni Nusantara", day(2, 8), addMonths(day(2, 8), 1), 3_885_000, "berjalan", new Date().toISOString()
  );

  // ── Proposal penawaran contoh (quote + meta peta slot)
  const slotId = async (brand: string, code: string) => (await get<{ id: number }>("SELECT id FROM ad_slots WHERE brand = ? AND code = ?", brand, code))?.id ?? null;
  const pkgId = async (brand: string, name: string) => (await get<{ id: number }>("SELECT id FROM packages WHERE brand = ? AND name = ?", brand, name))?.id ?? null;
  const proposals: { brand: string; contact: string; title: string; status: string; periode: string; slotCodes: string[]; pkg: string; items: { description: string; qty: number; unit: string; price: number; discount: number; tax_rate: number }[]; catatan?: string }[] = [
    {
      brand: "swara-bestari", contact: "Fadil Labs", title: "Proposal Kerja Sama & Penempatan Iklan — Kampanye Citra Merek", status: "terkirim", periode: "Januari – Maret 2027",
      slotCodes: ["billboard", "halfpage", "native"], pkg: "Candra",
      items: [
        { description: "Billboard 970×250 (beranda)", qty: 3, unit: "bulan", price: 1_000_000, discount: 0, tax_rate: 11 },
        { description: "Native “Mata Surat”", qty: 1, unit: "artikel", price: 1_750_000, discount: 0, tax_rate: 11 },
      ],
    },
    {
      brand: "bestari-kids", contact: "Studio Seni Nusantara", title: "Proposal Kemitraan Edukasi & Budaya Bestari Kids", status: "draft", periode: "Februari – April 2027",
      slotCodes: ["home_lead", "editorial_middle", "sponsor_logos"], pkg: "Ruang Cerita",
      items: [
        { description: "Home Lead 1200×300", qty: 2, unit: "bulan", price: 1_500_000, discount: 0, tax_rate: 11 },
        { description: "Editorial Middle 1000×400", qty: 2, unit: "bulan", price: 1_000_000, discount: 0, tax_rate: 11 },
      ],
    },
    {
      brand: "swara-bestari", contact: "Nur Irwantoro, M.Pd.", title: "Penawaran Paket Iklan Nataru dan Idul Fitri — PAKET IKLAN 3 IN 1", status: "draft", periode: "Desember 2026 – April 2027",
      slotCodes: ["billboard"], pkg: "PAKET IKLAN 3 IN 1",
      catatan: "Paket dapat disesuaikan dengan momen lain (Ramadan, HUT RI, festival budaya).",
      items: [
        { description: "PAKET IKLAN 3 IN 1 — Nataru & Idul Fitri (all in)", qty: 1, unit: "paket", price: 2_000_000, discount: 0, tax_rate: 0 },
      ],
    },
  ];
  for (const pr of proposals) {
    const totals = computeItemTotals(pr.items);
    const docNo = `PNW-${today.slice(0, 4)}-${await nextNumber("PNW", 4)}`;
    const slotIds = (await Promise.all(pr.slotCodes.map((c) => slotId(pr.brand, c)))).filter((x): x is number => x !== null);
    const meta = {
      type: "penawaran",
      periode: pr.periode,
      validity_days: 14,
      payment_terms: "50% di muka, 50% sebelum penayangan berakhir",
      package_ids: [(await pkgId(pr.brand, pr.pkg))].filter((x): x is number => x !== null),
      slot_ids: slotIds,
      selected_items: pr.items,
      catatan: pr.catatan || "",
    };
    await run(
      `INSERT INTO documents (kind, doc_no, brand, doc_date, due_date, status, contact_id, title, subject, ref_no, items, subtotal, discount_total, tax_total, total, paid, notes, terms, meta, created_at, updated_at)
       VALUES ('quote', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, 0, '', '', ?, ?, ?)`,
      docNo, pr.brand, day(0, 1), addMonths(day(0, 1), 14), pr.status, await contactId(pr.contact), pr.title, pr.title,
      JSON.stringify(pr.items), totals.subtotal, totals.discount_total, totals.tax_total, totals.total, JSON.stringify(meta),
      now.toISOString(), now.toISOString()
    );
  }
}


// ─────────────────────────────────────────────────────────────
//  Katalog paket momen — dijalankan setiap koneksi DB dibuka.
//  Idempoten: hanya menambah paket momen yang belum ada, sehingga
//  database lama (sebelum fitur paket momen) ikut terisi otomatis.
// ─────────────────────────────────────────────────────────────
export async function ensureMomentCatalog(): Promise<void> {
  const seeded = await get<{ value: string }>("SELECT value FROM settings WHERE key = 'seeded'");
  if (seeded?.value !== "1") return; // runSeed akan mengisi semuanya sekaligus
  let changed = false;
  for (const m of MOMENT_PACKAGES) {
    const exists = await get<{ id: number }>("SELECT id FROM packages WHERE brand = ? AND name = ?", m.brand, m.name);
    if (exists) continue;
    await run(
      "INSERT INTO packages (brand, name, tier, price, period, description, items, featured, active, sort, moment_detail) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?)",
      m.brand, m.name, m.tier, m.price, m.period, m.description, JSON.stringify(m.items), m.sort, JSON.stringify(m.detail)
    );
    changed = true;
  }
  for (const mp of MOMENT_PRODUCTS) {
    const exists = await get<{ id: number }>("SELECT id FROM products WHERE sku = ?", mp.sku);
    if (exists) continue;
    await run(
      "INSERT INTO products (sku, name, category, unit, price, cost, stock, min_stock, taxable, description, active) VALUES (?, ?, 'jasa', ?, ?, 0, 0, 0, 0, ?, 1)",
      mp.sku, mp.name, mp.unit, mp.price, mp.description
    );
    changed = true;
  }
  if (changed) await settingSet("moment_catalog_version", "1");
}

// ─────────────────────────────────────────────────────────────
//  Katalog slot tambahan — idempoten, dijalankan setiap koneksi DB
//  dibuka. Slot yang belum dikenal (mis. ditambahkan setelah rilis
//  awal, seperti carousel poster Swara Bestari) disisipkan otomatis
//  ke database lama tanpa menyentuh slot yang sudah ada.
// ─────────────────────────────────────────────────────────────
const EXTRA_SLOTS: [string, string, string, string, string, number, number, number, string][] = [
  ["swara-bestari", "poster_carousel", "Poster · carousel beranda (setelah Kronik)", "Beranda", "928 × 1009", 928, 1009, 0, "Carousel iklan poster di beranda Swara Bestari, setelah bagian Kronik. Gambar tampil utuh (rasio ±0,92:1); tarif fleksibel per kesepakatan (hubungi tim iklan), belum termasuk harga baku."],
];

export async function ensureSlotCatalog(): Promise<void> {
  const seeded = await get<{ value: string }>("SELECT value FROM settings WHERE key = 'seeded'");
  if (seeded?.value !== "1") return; // runSeed mengisi semuanya sekaligus
  let changed = false;
  for (const sl of EXTRA_SLOTS) {
    const exists = await get<{ id: number }>("SELECT id FROM ad_slots WHERE brand = ? AND code = ?", sl[0], sl[1]);
    if (exists) continue;
    const maxSort = (await get<{ m: number }>("SELECT COALESCE(MAX(sort), 0) AS m FROM ad_slots WHERE brand = ?", sl[0]))?.m ?? 0;
    await run(
      "INSERT INTO ad_slots (brand, code, name, placement, size, width, height, rate, unit, active, sort, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '/ bulan', 1, ?, ?)",
      sl[0], sl[1], sl[2], sl[3], sl[4], sl[5], sl[6], sl[7], Number(maxSort) + 1, sl[8]
    );
    changed = true;
  }
  if (changed) await settingSet("slot_catalog_version", "1");
}

// ─────────────────────────────────────────────────────────────
//  Katalog iklan poster — idempoten, dijalankan setiap koneksi DB
//  dibuka. Tabel dibuat di sini karena migrate() melewati DDL bila
//  tabel inti sudah ada (database lama seperti produksi).
//  Dua poster bawaan = poster yang sedang tayang di situs Swara
//  Bestari (carousel beranda, setelah Kronik).
// ─────────────────────────────────────────────────────────────
export async function ensurePosterTable(): Promise<void> {
  // Tabel mungkin sudah dibuat oleh pemilik basis data (mis. lewat SQL editor),
  // sedangkan role aplikasi tidak berhak menjalankan DDL indeks di atasnya.
  // Jadi: lewati DDL bila tabel sudah ada, dan jangan pernah gagalkan boot
  // karenanya — tabel hanya diperlukan oleh tab Poster Carousel.
  const exists = await get<{ n: number }>(
    "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = ? AND table_name = 'poster_ads'",
    DB_SCHEMA
  );
  if (Number(exists?.n ?? 0) > 0) return;
  try {
    await run(
      `CREATE TABLE IF NOT EXISTS ${DB_SCHEMA}.poster_ads (
        id SERIAL PRIMARY KEY,
        brand TEXT NOT NULL DEFAULT 'swara-bestari',
        name TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '',
        href TEXT NOT NULL DEFAULT '',
        active INTEGER NOT NULL DEFAULT 1,
        sort INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT ''
      )`
    );
    await run(`CREATE INDEX IF NOT EXISTS idx_poster_ads_brand ON ${DB_SCHEMA}.poster_ads(brand, sort)`);
  } catch (e) {
    console.warn("[seed] poster_ads belum dapat disiapkan:", e instanceof Error ? e.message : e);
  }
}

export async function ensurePosterCatalog(): Promise<void> {
  await ensurePosterTable();

  const seeded = await get<{ value: string }>("SELECT value FROM settings WHERE key = 'seeded'");
  if (seeded?.value !== "1") return; // runSeed mengisi semuanya; katalog disusulkan di boot berikutnya
  const flag = await get<{ value: string }>("SELECT value FROM settings WHERE key = 'poster_catalog_seeded'");
  if (flag?.value === "1") return;
  const cnt = await get<{ n: number }>("SELECT count(*)::int AS n FROM poster_ads");
  if (Number(cnt?.n ?? 0) === 0) {
    let sort = 1;
    for (const p of DEFAULT_POSTERS) {
      await run(
        "INSERT INTO poster_ads (brand, name, image, href, active, sort, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        p.brand, p.name, p.image, p.href, p.active, sort++, new Date().toISOString()
      );
    }
  }
  await settingSet("poster_catalog_seeded", "1");
}
