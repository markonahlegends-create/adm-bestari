"use server";

import { revalidatePath } from "next/cache";
import { run, get, all, hashPassword, logActivity } from "@/lib/db";
import { requireSession } from "@/lib/auth";
import { saveBrand, getBrand, setSetting } from "@/lib/queries";
import type { BrandKey } from "@/lib/types";

// ── Profil perusahaan (CRUD oleh super admin)
export async function saveCompany(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengubah profil perusahaan.");
  const f = (k: string) => String(formData.get(k) ?? "").trim();
  run(
    `UPDATE company SET name=?, legal_name=?, npwp=?, address=?, city=?, province=?, postal_code=?, phone=?, email=?, website=?, founded=?,
      director_name=?, director_title=?, bank_name=?, bank_account=?, bank_holder=?, npwp_address=?, default_tax_rate=?,
      invoice_prefix=?, receipt_prefix=?, letter_prefix=?, quote_prefix=?, delivery_prefix=?, notes=?, updated_at=? WHERE id=1`,
    f("name"), f("legal_name"), f("npwp"), f("address"), f("city"), f("province"), f("postal_code"), f("phone"), f("email"), f("website"), f("founded"),
    f("director_name"), f("director_title"), f("bank_name"), f("bank_account"), f("bank_holder"), f("npwp_address"), Number(f("default_tax_rate")) || 11,
    f("invoice_prefix") || "INV", f("receipt_prefix") || "KWT", f("letter_prefix") || "SRT", f("quote_prefix") || "PNW", f("delivery_prefix") || "SJ",
    f("notes"), new Date().toISOString()
  );
  logActivity(session.username, "ubah profil perusahaan", f("name"));
  revalidatePath("/pengaturan/perusahaan");
  revalidatePath("/dashboard");
}

// ── Profil brand & kop surat
export async function saveBrandAction(key: BrandKey, formData: FormData) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengubah profil brand.");
  const f = (k: string) => String(formData.get(k) ?? "").trim();
  const updated = saveBrand(key, {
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
  logActivity(session.username, "ubah profil brand", key);
  revalidatePath("/pengaturan/brand");
  revalidatePath("/dashboard");
}

// ── Pengguna (super admin)
export async function saveUser(input: { id?: number; username: string; name: string; email: string; role: string; password?: string; active?: boolean }) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat mengelola pengguna.");
  const username = input.username.trim().toLowerCase();
  if (!username) throw new Error("Username wajib diisi.");
  if (input.id) {
    run("UPDATE users SET username=?, name=?, email=?, role=?, active=? WHERE id=?", username, input.name, input.email, input.role, input.active ? 1 : 0, input.id);
    if (input.password && input.password.length >= 4) {
      run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(input.password), input.id);
    }
    if (input.id === session.id && !input.active) throw new Error("Tidak dapat menonaktifkan akun sendiri.");
  } else {
    if (!input.password || input.password.length < 4) throw new Error("Kata sandi minimal 4 karakter.");
    if (get<{ id: number }>("SELECT id FROM users WHERE username = ?", username)) throw new Error("Username sudah dipakai.");
    run("INSERT INTO users (username, password_hash, name, email, role, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      username, hashPassword(input.password), input.name, input.email, input.role, input.active === false ? 0 : 1, new Date().toISOString());
  }
  logActivity(session.username, input.id ? "ubah pengguna" : "tambah pengguna", username);
  revalidatePath("/pengaturan/pengguna");
}

export async function deleteUser(id: number) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin yang dapat menghapus pengguna.");
  if (id === session.id) throw new Error("Tidak dapat menghapus akun sendiri.");
  const admins = get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'super_admin' AND active = 1")?.c ?? 0;
  const target = get<{ role: string }>("SELECT role FROM users WHERE id = ?", id);
  if (target?.role === "super_admin" && admins <= 1) throw new Error("Harus ada minimal satu Super Admin aktif.");
  run("DELETE FROM users WHERE id = ?", id);
  logActivity(session.username, "hapus pengguna", String(id));
  revalidatePath("/pengaturan/pengguna");
}

// ── Kontak (customer / vendor)
export async function saveContact(input: { id?: number; name: string; type: string; company_name: string; email: string; phone: string; address: string; city: string; npwp: string; notes: string }) {
  const session = await requireSession();
  if (!input.name.trim()) throw new Error("Nama kontak wajib diisi.");
  if (input.id) {
    run("UPDATE contacts SET name=?, type=?, company_name=?, email=?, phone=?, address=?, city=?, npwp=?, notes=? WHERE id=?",
      input.name, input.type, input.company_name, input.email, input.phone, input.address, input.city, input.npwp, input.notes, input.id);
  } else {
    const existing = all<{ code: string }>("SELECT code FROM contacts WHERE code LIKE 'CUS-%'");
    const maxUsed = existing.reduce((m, r) => { const n = Number(String(r.code).slice(4)); return Number.isFinite(n) && n > m ? n : m; }, 0);
    const code = `CUS-${String(maxUsed + 1).padStart(3, "0")}`;
    run("INSERT INTO contacts (code, name, type, company_name, email, phone, address, city, npwp, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      code, input.name, input.type, input.company_name, input.email, input.phone, input.address, input.city, input.npwp, input.notes, new Date().toISOString());
  }
  logActivity(session.username, input.id ? "ubah kontak" : "tambah kontak", input.name);
  revalidatePath("/kontak");
}

export async function deleteContact(id: number) {
  const session = await requireSession();
  const used = get<{ c: number }>("SELECT COUNT(*) AS c FROM documents WHERE contact_id = ?", id)?.c ?? 0;
  if (used > 0) throw new Error("Kontak memiliki riwayat dokumen sehingga tidak dapat dihapus.");
  run("DELETE FROM contacts WHERE id = ?", id);
  logActivity(session.username, "hapus kontak", String(id));
  revalidatePath("/kontak");
}

// ── Produk & jasa
export async function saveProduct(input: { id?: number; sku: string; name: string; category: string; unit: string; price: number; cost: number; stock: number; min_stock: number; taxable: boolean; description: string; active: boolean }) {
  const session = await requireSession();
  if (!input.name.trim()) throw new Error("Nama produk wajib diisi.");
  if (input.id) {
    run("UPDATE products SET sku=?, name=?, category=?, unit=?, price=?, cost=?, stock=?, min_stock=?, taxable=?, description=?, active=? WHERE id=?",
      input.sku, input.name, input.category, input.unit, Number(input.price) || 0, Number(input.cost) || 0, Number(input.stock) || 0, Number(input.min_stock) || 0, input.taxable ? 1 : 0, input.description, input.active ? 1 : 0, input.id);
  } else {
    run("INSERT INTO products (sku, name, category, unit, price, cost, stock, min_stock, taxable, description, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      input.sku, input.name, input.category, input.unit, Number(input.price) || 0, Number(input.cost) || 0, Number(input.stock) || 0, Number(input.min_stock) || 0, input.taxable ? 1 : 0, input.description, input.active ? 1 : 0);
  }
  logActivity(session.username, input.id ? "ubah produk" : "tambah produk", input.name);
  revalidatePath("/produk");
}

export async function deleteProduct(id: number) {
  const session = await requireSession();
  run("DELETE FROM products WHERE id = ?", id);
  logActivity(session.username, "hapus produk", String(id));
  revalidatePath("/produk");
}

// ── Slot iklan (CRUD)
export async function saveAdSlot(input: { id?: number; brand: string; code: string; name: string; placement: string; size: string; width: number; height: number; rate: number; unit: string; active: boolean; note: string; sort: number }) {
  const session = await requireSession();
  if (input.id) {
    run("UPDATE ad_slots SET brand=?, code=?, name=?, placement=?, size=?, width=?, height=?, rate=?, unit=?, active=?, note=?, sort=? WHERE id=?",
      input.brand, input.code, input.name, input.placement, input.size, Number(input.width) || 0, Number(input.height) || 0, Number(input.rate) || 0, input.unit, input.active ? 1 : 0, input.note, Number(input.sort) || 0, input.id);
  } else {
    run("INSERT INTO ad_slots (brand, code, name, placement, size, width, height, rate, unit, active, sort, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      input.brand, input.code, input.name, input.placement, input.size, Number(input.width) || 0, Number(input.height) || 0, Number(input.rate) || 0, input.unit, input.active ? 1 : 0, Number(input.sort) || 0, input.note);
  }
  logActivity(session.username, input.id ? "ubah slot iklan" : "tambah slot iklan", input.name);
  revalidatePath("/iklan");
}

export async function deleteAdSlot(id: number) {
  await requireSession();
  run("DELETE FROM ad_slots WHERE id = ?", id);
  revalidatePath("/iklan");
}

// ── Paket kemitraan
export async function savePackage(input: { id?: number; brand: string; name: string; tier: string; price: number; period: string; description: string; items: string[]; featured: boolean; active: boolean; sort: number }) {
  const session = await requireSession();
  const itemsJson = JSON.stringify((input.items || []).filter((x) => x.trim() !== ""));
  if (input.id) {
    run("UPDATE packages SET brand=?, name=?, tier=?, price=?, period=?, description=?, items=?, featured=?, active=?, sort=? WHERE id=?",
      input.brand, input.name, input.tier, Number(input.price) || 0, input.period, input.description, itemsJson, input.featured ? 1 : 0, input.active ? 1 : 0, Number(input.sort) || 0, input.id);
  } else {
    run("INSERT INTO packages (brand, name, tier, price, period, description, items, featured, active, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      input.brand, input.name, input.tier, Number(input.price) || 0, input.period, input.description, itemsJson, input.featured ? 1 : 0, input.active ? 1 : 0, Number(input.sort) || 0);
  }
  revalidatePath("/iklan");
}

export async function deletePackage(id: number) {
  await requireSession();
  run("DELETE FROM packages WHERE id = ?", id);
  revalidatePath("/iklan");
}

// ── Media / ledger
export async function saveLedger(input: { id?: number; brand: string; name: string; publisher: string; frequency: string; circulation: number; readers: number; audience_note: string; active: boolean }) {
  await requireSession();
  if (input.id) {
    run("UPDATE ledgers SET brand=?, name=?, publisher=?, frequency=?, circulation=?, readers=?, audience_note=?, active=? WHERE id=?",
      input.brand, input.name, input.publisher, input.frequency, Number(input.circulation) || 0, Number(input.readers) || 0, input.audience_note, input.active ? 1 : 0, input.id);
  } else {
    run("INSERT INTO ledgers (brand, name, publisher, frequency, circulation, readers, audience_note, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      input.brand, input.name, input.publisher, input.frequency, Number(input.circulation) || 0, Number(input.readers) || 0, input.audience_note, input.active ? 1 : 0, new Date().toISOString());
  }
  revalidatePath("/iklan");
}

// ── Kerja sama iklan (deal)
export async function saveAdDeal(input: { id?: number; brand: string; contact_id: number | null; package_id: number | null; slot_ids: number[]; title: string; start_date: string; end_date: string; value: number; status: string; notes: string }) {
  const session = await requireSession();
  if (input.id) {
    run("UPDATE ad_deals SET brand=?, contact_id=?, package_id=?, slot_ids=?, title=?, start_date=?, end_date=?, value=?, status=?, notes=? WHERE id=?",
      input.brand, input.contact_id, input.package_id, JSON.stringify(input.slot_ids || []), input.title, input.start_date, input.end_date, Number(input.value) || 0, input.status, input.notes, input.id);
    logActivity(session.username, "ubah kerja sama iklan", input.title);
  } else {
    const key = `DEAL-${new Date().getFullYear()}`;
    const usedDeals = all<{ deal_no: string }>("SELECT deal_no FROM ad_deals WHERE deal_no LIKE ?", `${key}-%`);
    const maxUsed = usedDeals.reduce((m, r) => { const n = Number(String(r.deal_no).slice(key.length + 1)); return Number.isFinite(n) && n > m ? n : m; }, 0);
    const dealNo = `${key}-${String(maxUsed + 1).padStart(4, "0")}`;
    run("INSERT INTO ad_deals (deal_no, brand, contact_id, package_id, slot_ids, title, start_date, end_date, value, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      dealNo, input.brand, input.contact_id, input.package_id, JSON.stringify(input.slot_ids || []), input.title, input.start_date, input.end_date, Number(input.value) || 0, input.status, input.notes, new Date().toISOString());
    logActivity(session.username, "kerja sama iklan baru", input.title);
  }
  revalidatePath("/iklan");
}

export async function deleteAdDeal(id: number) {
  await requireSession();
  run("DELETE FROM ad_deals WHERE id = ?", id);
  revalidatePath("/iklan");
}

// ── Pengaturan umum pajak default
export async function saveGeneralSetting(key: string, value: string) {
  const session = await requireSession();
  if (session.role !== "super_admin") throw new Error("Hanya Super Admin.");
  setSetting(key, value);
  revalidatePath("/pengaturan/data");
}
