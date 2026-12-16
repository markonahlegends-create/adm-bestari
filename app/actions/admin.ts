"use server";

import { act } from "@/lib/actionResult";

import { revalidatePath } from "next/cache";
import { run, get, all, hashPassword, logActivity } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { saveBrand, getBrand, setSetting } from "@/lib/queries";
import { MOMENT_BY_NAME } from "@/lib/momentPackages";
import { validasiPosterInput, BATAS_POSTER } from "@/lib/posters";
import type { BrandKey } from "@/lib/types";

// ── Profil perusahaan (CRUD oleh super admin)
async function saveCompany_impl(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengubah profil perusahaan.");
  const f = (k: string) => String(formData.get(k) ?? "").trim();
  await run(
    `UPDATE company SET name=?, legal_name=?, npwp=?, address=?, city=?, province=?, postal_code=?, phone=?, email=?, website=?, founded=?,
      director_name=?, director_title=?, bank_name=?, bank_account=?, bank_holder=?, npwp_address=?, default_tax_rate=?,
      invoice_prefix=?, receipt_prefix=?, letter_prefix=?, quote_prefix=?, delivery_prefix=?, notes=?, updated_at=? WHERE id=1`,
    f("name"), f("legal_name"), f("npwp"), f("address"), f("city"), f("province"), f("postal_code"), f("phone"), f("email"), f("website"), f("founded"),
    f("director_name"), f("director_title"), f("bank_name"), f("bank_account"), f("bank_holder"), f("npwp_address"), Number(f("default_tax_rate")) || 11,
    f("invoice_prefix") || "INV", f("receipt_prefix") || "KWT", f("letter_prefix") || "SRT", f("quote_prefix") || "PNW", f("delivery_prefix") || "SJ",
    f("notes"), new Date().toISOString()
  );
  await logActivity(session.username, "ubah profil perusahaan", f("name"));
  revalidatePath("/pengaturan/perusahaan");
  revalidatePath("/dashboard");
}

// ── Profil brand & kop surat
async function saveBrandAction_impl(key: BrandKey, formData: FormData) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengubah profil brand.");
  const f = (k: string) => String(formData.get(k) ?? "").trim();
  const updated = await saveBrand(key, {
    name: f("name"),
    tagline: f("tagline"),
    about: f("about"),
    website: f("website"),
    email: f("email"),
    phone: f("phone"),
    whatsapp: f("whatsapp"),
    address: f("address"),
    city: f("city"),
    established: f("established"),
    legalName: f("legalName"),
    signerName: f("signerName"),
    signerTitle: f("signerTitle"),
    npwp: f("npwp"),
    bankName: f("bankName"),
    bankAccount: f("bankAccount"),
    bankHolder: f("bankHolder"),
  });
  void updated;
  await logActivity(session.username, "ubah profil brand", key);
  revalidatePath("/pengaturan/brand");
  revalidatePath("/dashboard");
}

// ── Pengguna (super admin)
async function saveUser_impl(input: { id?: number; username: string; name: string; email: string; role: string; password?: string; active?: boolean }) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengelola pengguna.");
  const username = input.username.trim().toLowerCase();
  if (!username) throw new Error("Username wajib diisi.");
  if (input.id) {
    if (input.id === session.id && !input.active) throw new Error("Tidak dapat menonaktifkan akun sendiri.");
    const clash = await get<{ id: number }>("SELECT id FROM users WHERE username = ? AND id <> ?", username, input.id);
    if (clash) throw new Error("Username sudah dipakai pengguna lain.");
    // Jangan menurunkan/menonaktifkan Super Admin terakhir
    const target = await get<{ role: string }>("SELECT role FROM users WHERE id = ?", input.id);
    if (target?.role === "super_admin" && input.role !== "super_admin") {
      const admins = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND active = 1"))?.c ?? 0;
      if (admins <= 1) throw new Error("Harus ada minimal satu Super Admin aktif.");
    }
    await run("UPDATE users SET username=?, name=?, email=?, role=?, active=? WHERE id=?", username, input.name, input.email, input.role, input.active ? 1 : 0, input.id);
    if (input.password && input.password.length >= 4) {
      await run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(input.password), input.id);
    }
  } else {
    if (!input.password || input.password.length < 4) throw new Error("Kata sandi minimal 4 karakter.");
    if (await get<{ id: number }>("SELECT id FROM users WHERE username = ?", username)) throw new Error("Username sudah dipakai.");
    await run("INSERT INTO users (username, password_hash, name, email, role, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      username, hashPassword(input.password), input.name, input.email, input.role, input.active === false ? 0 : 1, new Date().toISOString());
  }
  await logActivity(session.username, input.id ? "ubah pengguna" : "tambah pengguna", username);
  revalidatePath("/pengaturan/pengguna");
}

async function deleteUser_impl(id: number) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat menghapus pengguna.");
  if (id === session.id) throw new Error("Tidak dapat menghapus akun sendiri.");
  const admins = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND active = 1"))?.c ?? 0;
  const target = await get<{ role: string }>("SELECT role FROM users WHERE id = ?", id);
  if (target?.role === "super_admin" && admins <= 1) throw new Error("Harus ada minimal satu Super Admin aktif.");
  await run("DELETE FROM users WHERE id = ?", id);
  await logActivity(session.username, "hapus pengguna", String(id));
  revalidatePath("/pengaturan/pengguna");
}

// ── Kontak (customer / vendor)
async function saveContact_impl(input: { id?: number; name: string; type: string; company_name: string; email: string; phone: string; address: string; city: string; npwp: string; notes: string }) {
  const session = await requireSession();
  if (!String(input.name || "").trim()) throw new Error("Nama kontak wajib diisi.");
  const cName = String(input.name || "").trim();
  const cType = String(input.type || "customer");
  const cCo = String(input.company_name || "");
  const cEmail = String(input.email || "");
  const cPhone = String(input.phone || "");
  const cAddr = String(input.address || "");
  const cCity = String(input.city || "");
  const cNpwp = String(input.npwp || "");
  const cNotes = String(input.notes || "");
  if (input.id) {
    await run("UPDATE contacts SET name=?, type=?, company_name=?, email=?, phone=?, address=?, city=?, npwp=?, notes=? WHERE id=?",
      cName, cType, cCo, cEmail, cPhone, cAddr, cCity, cNpwp, cNotes, input.id);
  } else {
    const existing = await all<{ code: string }>("SELECT code FROM contacts WHERE code LIKE 'CUS-%'");
    const maxUsed = existing.reduce((m, r) => { const n = Number(String(r.code).slice(4)); return Number.isFinite(n) && n > m ? n : m; }, 0);
    const code = `CUS-${String(maxUsed + 1).padStart(3, "0")}`;
    await run("INSERT INTO contacts (code, name, type, company_name, email, phone, address, city, npwp, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      code, cName, cType, cCo, cEmail, cPhone, cAddr, cCity, cNpwp, cNotes, new Date().toISOString());
  }
  await logActivity(session.username, input.id ? "ubah kontak" : "tambah kontak", input.name);
  revalidatePath("/kontak");
}

async function deleteContact_impl(id: number) {
  const session = await requireSession();
  const used = (await get<{ c: number }>("SELECT COUNT(*) AS c FROM documents WHERE contact_id = ?", id))?.c ?? 0;
  if (used > 0) throw new Error("Kontak memiliki riwayat dokumen sehingga tidak dapat dihapus.");
  await run("DELETE FROM contacts WHERE id = ?", id);
  await logActivity(session.username, "hapus kontak", String(id));
  revalidatePath("/kontak");
}

// ── Produk & jasa
async function saveProduct_impl(input: { id?: number; sku: string; name: string; category: string; unit: string; price: number; cost: number; stock: number; min_stock: number; taxable: boolean; description: string; active: boolean }) {
  const session = await requireSession();
  if (!String(input.name || "").trim()) throw new Error("Nama produk wajib diisi.");
  const pSku = String(input.sku || "");
  const pCat = String(input.category || "jasa");
  const pUnit = String(input.unit || "paket");
  const pDesc = String(input.description || "");
  if (input.id) {
    await run("UPDATE products SET sku=?, name=?, category=?, unit=?, price=?, cost=?, stock=?, min_stock=?, taxable=?, description=?, active=? WHERE id=?",
      pSku, input.name, pCat, pUnit, Number(input.price) || 0, Number(input.cost) || 0, Number(input.stock) || 0, Number(input.min_stock) || 0, input.taxable ? 1 : 0, pDesc, input.active ? 1 : 0, input.id);
  } else {
    await run("INSERT INTO products (sku, name, category, unit, price, cost, stock, min_stock, taxable, description, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      pSku, input.name, pCat, pUnit, Number(input.price) || 0, Number(input.cost) || 0, Number(input.stock) || 0, Number(input.min_stock) || 0, input.taxable ? 1 : 0, pDesc, input.active ? 1 : 0);
  }
  await logActivity(session.username, input.id ? "ubah produk" : "tambah produk", input.name);
  revalidatePath("/produk");
}

async function deleteProduct_impl(id: number) {
  const session = await requireSession();
  await run("DELETE FROM products WHERE id = ?", id);
  await logActivity(session.username, "hapus produk", String(id));
  revalidatePath("/produk");
}

// ── Slot iklan (CRUD)
async function saveAdSlot_impl(input: { id?: number; brand: string; code: string; name: string; placement: string; size: string; width: number; height: number; rate: number; unit: string; active: boolean; note: string; sort: number }) {
  const session = await requireSession();
  const slCode = String(input.code || "");
  const slName = String(input.name || "");
  const slPlace = String(input.placement || "");
  const slSize = String(input.size || "");
  const slUnit = String(input.unit || "/ bulan");
  const slNote = String(input.note || "");
  if (input.id) {
    await run("UPDATE ad_slots SET brand=?, code=?, name=?, placement=?, size=?, width=?, height=?, rate=?, unit=?, active=?, note=?, sort=? WHERE id=?",
      input.brand, slCode, slName, slPlace, slSize, Number(input.width) || 0, Number(input.height) || 0, Number(input.rate) || 0, slUnit, input.active ? 1 : 0, slNote, Number(input.sort) || 0, input.id);
  } else {
    await run("INSERT INTO ad_slots (brand, code, name, placement, size, width, height, rate, unit, active, sort, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      input.brand, slCode, slName, slPlace, slSize, Number(input.width) || 0, Number(input.height) || 0, Number(input.rate) || 0, slUnit, input.active ? 1 : 0, Number(input.sort) || 0, slNote);
  }
  await logActivity(session.username, input.id ? "ubah slot iklan" : "tambah slot iklan", input.name);
  revalidatePath("/iklan");
}

async function deleteAdSlot_impl(id: number) {
  await requireSession();
  // Bersihkan referensi slot pada deal agar tidak menyisakan id yatim
  const deals = await all<{ id: number; slot_ids: string }>("SELECT id, slot_ids FROM ad_deals WHERE slot_ids LIKE ?", `%${id}%`);
  for (const d of deals) {
    let arr: number[] = [];
    try { arr = JSON.parse(d.slot_ids || "[]"); } catch { arr = []; }
    const next = arr.filter((x) => Number(x) !== id);
    if (next.length !== arr.length) await run("UPDATE ad_deals SET slot_ids = ? WHERE id = ?", JSON.stringify(next), d.id);
  }
  await run("DELETE FROM ad_slots WHERE id = ?", id);
  revalidatePath("/iklan");
}

// ── Paket kemitraan
async function savePackage_impl(input: { id?: number; brand: string; name: string; tier: string; price: number; period: string; description: string; items: string[]; featured: boolean; active: boolean; sort: number; moment_detail?: string }) {
  const session = await requireSession();
  if (!String(input.name || "").trim()) throw new Error("Nama paket wajib diisi.");
  const itemsJson = JSON.stringify((input.items || []).map((x) => String(x).trim()).filter((x) => x !== ""));
  // Pertahankan (atau isi otomatis) format baku paket momen bila nama/tier-nya paket momen
  let detail = String(input.moment_detail || "").trim();
  if (!detail) {
    const known = MOMENT_BY_NAME[input.name];
    if (known) detail = JSON.stringify(known);
  } else {
    try { JSON.parse(detail); } catch { detail = ""; }
    const known = MOMENT_BY_NAME[input.name];
    if (!detail && known) detail = JSON.stringify(known);
  }
  const pkgTier = String(input.tier || "");
  const pkgPeriod = String(input.period || "/ bulan");
  const pkgDesc = String(input.description || "");
  if (input.id) {
    await run("UPDATE packages SET brand=?, name=?, tier=?, price=?, period=?, description=?, items=?, featured=?, active=?, sort=?, moment_detail=? WHERE id=?",
      input.brand, input.name, pkgTier, Number(input.price) || 0, pkgPeriod, pkgDesc, itemsJson, input.featured ? 1 : 0, input.active ? 1 : 0, Number(input.sort) || 0, detail, input.id);
  } else {
    await run("INSERT INTO packages (brand, name, tier, price, period, description, items, featured, active, sort, moment_detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      input.brand, input.name, pkgTier, Number(input.price) || 0, pkgPeriod, pkgDesc, itemsJson, input.featured ? 1 : 0, input.active ? 1 : 0, Number(input.sort) || 0, detail);
  }
  await logActivity(session.username, input.id ? "ubah paket" : "tambah paket", input.name);
  revalidatePath("/iklan");
}

async function deletePackage_impl(id: number) {
  await requireSession();
  await run("UPDATE ad_deals SET package_id = NULL WHERE package_id = ?", id);
  await run("DELETE FROM packages WHERE id = ?", id);
  revalidatePath("/iklan");
}

// ── Media / ledger
async function saveLedger_impl(input: { id?: number; brand: string; name: string; publisher: string; frequency: string; circulation: number; readers: number; audience_note: string; active: boolean }) {
  await requireSession();
  if (!String(input.name || "").trim()) throw new Error("Nama media wajib diisi.");
  if (input.id) {
    await run("UPDATE ledgers SET brand=?, name=?, publisher=?, frequency=?, circulation=?, readers=?, audience_note=?, active=? WHERE id=?",
      input.brand, String(input.name || ""), String(input.publisher || ""), String(input.frequency || "Bulanan"), Number(input.circulation) || 0, Number(input.readers) || 0, String(input.audience_note || ""), input.active ? 1 : 0, input.id);
  } else {
    await run("INSERT INTO ledgers (brand, name, publisher, frequency, circulation, readers, audience_note, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      input.brand, String(input.name || ""), String(input.publisher || ""), String(input.frequency || "Bulanan"), Number(input.circulation) || 0, Number(input.readers) || 0, String(input.audience_note || ""), input.active ? 1 : 0, new Date().toISOString());
  }
  revalidatePath("/iklan");
}

// ── Kerja sama iklan (deal)
async function saveAdDeal_impl(input: { id?: number; brand: string; contact_id: number | null; package_id: number | null; slot_ids: number[]; title: string; start_date: string; end_date: string; value: number; status: string; notes: string }) {
  const session = await requireSession();
  const dlTitle = String(input.title || "");
  const dlStart = String(input.start_date || "");
  const dlEnd = String(input.end_date || "");
  const dlStatus = String(input.status || "draft");
  const dlNotes = String(input.notes || "");
  if (input.id) {
    await run("UPDATE ad_deals SET brand=?, contact_id=?, package_id=?, slot_ids=?, title=?, start_date=?, end_date=?, value=?, status=?, notes=? WHERE id=?",
      input.brand, input.contact_id, input.package_id, JSON.stringify(input.slot_ids || []), dlTitle, dlStart, dlEnd, Number(input.value) || 0, dlStatus, dlNotes, input.id);
    await logActivity(session.username, "ubah kerja sama iklan", dlTitle);
  } else {
    const key = `DEAL-${new Date().getFullYear()}`;
    const usedDeals = await all<{ deal_no: string }>("SELECT deal_no FROM ad_deals WHERE deal_no LIKE ?", `${key}-%`);
    const maxUsed = usedDeals.reduce((m, r) => { const n = Number(String(r.deal_no).slice(key.length + 1)); return Number.isFinite(n) && n > m ? n : m; }, 0);
    const dealNo = `${key}-${String(maxUsed + 1).padStart(4, "0")}`;
    await run("INSERT INTO ad_deals (deal_no, brand, contact_id, package_id, slot_ids, title, start_date, end_date, value, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      dealNo, input.brand, input.contact_id, input.package_id, JSON.stringify(input.slot_ids || []), dlTitle, dlStart, dlEnd, Number(input.value) || 0, dlStatus, dlNotes, new Date().toISOString());
    await logActivity(session.username, "kerja sama iklan baru", dlTitle);
  }
  revalidatePath("/iklan");
}

async function deleteAdDeal_impl(id: number) {
  await requireSession();
  await run("DELETE FROM ad_deals WHERE id = ?", id);
  revalidatePath("/iklan");
}

// ── Iklan poster (carousel beranda situs, setelah Kronik)
// Aturan sama dengan situs SWARA-BESTARI: maks 50 poster, gambar /img/… atau
// URL https, tautan http/https, poster aktif wajib nama + gambar.
async function savePosterAd_impl(input: { id?: number; brand: string; name: string; image: string; href: string; active: boolean; sort: number }) {
  const session = await requireSession();
  const brand = input.brand === "bestari-kids" ? "bestari-kids" : "swara-bestari";
  const clean = validasiPosterInput(input);
  if (!input.id) {
    const cnt = await get<{ n: number }>("SELECT count(*)::int AS n FROM poster_ads");
    if (Number(cnt?.n ?? 0) >= BATAS_POSTER) throw new Error(`Maksimal ${BATAS_POSTER} poster.`);
  }
  if (input.id) {
    await run(
      "UPDATE poster_ads SET brand=?, name=?, image=?, href=?, active=?, sort=? WHERE id=?",
      brand, clean.name, clean.image, clean.href, input.active ? 1 : 0, Number(input.sort) || 0, input.id
    );
  } else {
    const maxSort = (await get<{ m: number }>("SELECT COALESCE(MAX(sort), 0) AS m FROM poster_ads WHERE brand = ?", brand))?.m ?? 0;
    await run(
      "INSERT INTO poster_ads (brand, name, image, href, active, sort, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      brand, clean.name, clean.image, clean.href, input.active ? 1 : 0, Number(input.sort) || Number(maxSort) + 1, new Date().toISOString()
    );
  }
  await logActivity(session.username, input.id ? "ubah poster" : "tambah poster", clean.name || "(tanpa nama)");
  revalidatePath("/iklan");
}

async function deletePosterAd_impl(id: number) {
  const session = await requireSession();
  await run("DELETE FROM poster_ads WHERE id = ?", id);
  await logActivity(session.username, "hapus poster", String(id));
  revalidatePath("/iklan");
}

// ── Pengaturan umum pajak default
async function saveGeneralSetting_impl(key: string, value: string) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin.");
  await setSetting(key, value);
  revalidatePath("/pengaturan/data");
}


// ── Tambah kontak cepat dari dalam dokumen (invoice, penawaran, proposal, surat)
// Mengembalikan baris kontak baru agar form dokumen dapat langsung memilihnya.
async function createContactQuick_impl(input: {
  name: string;
  type?: string;
  company_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
}) {
  const session = await requireSession();
  const name = String(input.name || "").trim();
  if (!name) throw new Error("Nama kontak wajib diisi.");
  const type = ["customer", "vendor", "both"].includes(input.type || "") ? (input.type as string) : "customer";
  const prefix = type === "vendor" ? "VEN" : "CUS";
  const existing = await all<{ code: string }>("SELECT code FROM contacts WHERE code LIKE ?", `${prefix}-%`);
  const maxUsed = existing.reduce((m, r) => {
    const n = Number(String(r.code).slice(prefix.length + 1));
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  const code = `${prefix}-${String(maxUsed + 1).padStart(3, "0")}`;
  const r = await run(
    "INSERT INTO contacts (code, name, type, company_name, email, phone, address, city, npwp, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', ?)",
    code, name, type, String(input.company_name || "").trim(), String(input.email || "").trim(), String(input.phone || "").trim(),
    String(input.address || "").trim(), String(input.city || "").trim(), new Date().toISOString()
  );
  await logActivity(session.username, "tambah kontak (cepat)", name);
  revalidatePath("/kontak");
  const row = await get<Record<string, unknown>>("SELECT * FROM contacts WHERE id = ?", r.lastInsertRowid);
  return { id: r.lastInsertRowid, code, contact: row };
}

// ── Ekspor aksi terbungkus: hasil selalu {{ ok, data|error }} agar pesan error tampil di UI
// Form native (bukan fetch klien) — error dilempar ke error boundary Next.js
export async function saveCompany(formData: FormData): Promise<void> {
  await act(async () => { await saveCompany_impl(formData); }).then((r) => { if (!r.ok) throw new Error(r.error); });
}

export async function saveBrandAction(key: BrandKey, formData: FormData): Promise<void> {
  await act(async () => { await saveBrandAction_impl(key, formData); }).then((r) => { if (!r.ok) throw new Error(r.error); });
}

export async function saveUser(...args: Parameters<typeof saveUser_impl>) {
  return act(() => saveUser_impl(...args));
}

export async function deleteUser(...args: Parameters<typeof deleteUser_impl>) {
  return act(() => deleteUser_impl(...args));
}

export async function saveContact(...args: Parameters<typeof saveContact_impl>) {
  return act(() => saveContact_impl(...args));
}

export async function deleteContact(...args: Parameters<typeof deleteContact_impl>) {
  return act(() => deleteContact_impl(...args));
}

export async function saveProduct(...args: Parameters<typeof saveProduct_impl>) {
  return act(() => saveProduct_impl(...args));
}

export async function deleteProduct(...args: Parameters<typeof deleteProduct_impl>) {
  return act(() => deleteProduct_impl(...args));
}

export async function saveAdSlot(...args: Parameters<typeof saveAdSlot_impl>) {
  return act(() => saveAdSlot_impl(...args));
}

export async function deleteAdSlot(...args: Parameters<typeof deleteAdSlot_impl>) {
  return act(() => deleteAdSlot_impl(...args));
}

export async function savePackage(...args: Parameters<typeof savePackage_impl>) {
  return act(() => savePackage_impl(...args));
}

export async function deletePackage(...args: Parameters<typeof deletePackage_impl>) {
  return act(() => deletePackage_impl(...args));
}

export async function saveLedger(...args: Parameters<typeof saveLedger_impl>) {
  return act(() => saveLedger_impl(...args));
}

export async function saveAdDeal(...args: Parameters<typeof saveAdDeal_impl>) {
  return act(() => saveAdDeal_impl(...args));
}

export async function deleteAdDeal(...args: Parameters<typeof deleteAdDeal_impl>) {
  return act(() => deleteAdDeal_impl(...args));
}

export async function savePosterAd(...args: Parameters<typeof savePosterAd_impl>) {
  return act(() => savePosterAd_impl(...args));
}

export async function deletePosterAd(...args: Parameters<typeof deletePosterAd_impl>) {
  return act(() => deletePosterAd_impl(...args));
}

export async function saveGeneralSetting(...args: Parameters<typeof saveGeneralSetting_impl>) {
  return act(() => saveGeneralSetting_impl(...args));
}

export async function createContactQuick(...args: Parameters<typeof createContactQuick_impl>) {
  return act(() => createContactQuick_impl(...args));
}
