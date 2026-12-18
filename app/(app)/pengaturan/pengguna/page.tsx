import PageTop from "@/components/PageTop";
import { PageHeader, SectionCard } from "@/components/ui";
import UserManager from "@/components/UserManager";
import { all } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ShieldAlert, ShieldCheck, Shield, User as UserIcon } from "lucide-react";

export const metadata = { title: "Pengguna" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await getSession();
  const users = await all<{ id: number; username: string; name: string; email: string; role: string; active: number; created_at: string }>(
    "SELECT id, username, name, email, role, active, created_at FROM users ORDER BY id"
  );
  const isSuper = session?.role === "super_admin";
  if (!isSuper) {
    return (
      <>
        <PageTop title="Pengguna" subtitle="Manajemen akun dan hak akses" />
        <main className="flex-1 p-4 lg:p-7">
          <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm font-medium text-amber-800">
            <ShieldAlert className="h-5 w-5 shrink-0" /> Halaman manajemen pengguna hanya dapat diakses oleh Super Admin.
          </div>
        </main>
      </>
    );
  }
  return (
    <>
      <PageTop title="Pengguna" subtitle="Manajemen akun dan hak akses aplikasi" />
      <main className="flex-1 space-y-5 p-4 lg:p-7">
        <PageHeader hideTitle title="Manajemen Pengguna" desc="Kelola akun, peran, dan status aktif. Minimal satu Super Admin aktif harus tersedia." />
        <UserManager users={users} currentUserId={session?.id ?? 0} />
        <SectionCard title="Matriks Hak Akses" desc="Ringkasan izin per peran">
          <div className="grid gap-4 p-5 md:grid-cols-3">
            {[
              { icon: ShieldCheck, label: "Super Admin", cls: "bg-[#a63d28]", items: ["Semua modul & laporan", "Profil perusahaan & brand", "Manajemen pengguna", "Tutup buku tahunan", "Backup / ekspor data"] },
              { icon: Shield, label: "Admin", cls: "bg-[#2f6690]", items: ["Semua transaksi & dokumen", "Kontak, produk, iklan", "Surat & proposal", "Lihat laporan"] },
              { icon: UserIcon, label: "Staf", cls: "bg-[#5b6478]", items: ["Buat & lihat dokumen", "Kontak & produk (lihat)", "Surat-menyurat", "Tanpa pengaturan"] },
            ].map((r) => {
              const Icon = r.icon;
              return (
                <div key={r.label} className="rounded-2xl border border-[#1f2a44]/10 bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <span className={`grid h-9 w-9 place-items-center rounded-xl text-white ${r.cls}`}><Icon className="h-4.5 w-4.5" /></span>
                    <p className="text-sm font-extrabold text-[#1f2a44]">{r.label}</p>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs text-[#4b5670]">
                    {r.items.map((it) => (<li key={it} className="flex gap-1.5"><span className="text-[#a63d28]">✓</span>{it}</li>))}
                  </ul>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </main>
    </>
  );
}
