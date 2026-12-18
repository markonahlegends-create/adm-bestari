import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata = { title: "Masuk" };

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");
  return (
    <main className="relative grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      {/* Panel kiri — identitas */}
      <section className="relative hidden overflow-hidden bg-[#16213a] text-[#fbf8f1] lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#a63d28]/40 blur-3xl" />
        <div className="absolute -bottom-32 -right-16 h-[28rem] w-[28rem] rounded-full bg-[#b08736]/30 blur-3xl" />
        <div className="paper-grain pointer-events-none absolute inset-0" />
        <div className="relative p-12">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#e3a72f] text-[#1f2a44]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 20V9M12 9c0-3 2-6 6-6 0 4-2 6-6 6ZM12 13c0-2.5-2-5-5.5-5 0 3.3 2 5 5.5 5Z" />
              </svg>
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight">Adm Bestari</p>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e1c577]">Administrasi &amp; Keuangan</p>
            </div>
          </div>

          <h1 className="font-bk-display mt-16 max-w-xl text-5xl font-semibold leading-[1.04] tracking-tight">
            Satu ruang kerja untuk <em className="text-[#e3a72f]">dua redaksi</em>, satu pembukuan yang rapi.
          </h1>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#c9d0e0]">
            Pencatatan keuangan, laporan akuntansi, surat-menyurat berkop Bestari Kids &amp; Swara Bestari, proposal
            penawaran dengan peta slot iklan, invoice, kuitansi, nota, dan surat jalan — semuanya dalam satu aplikasi.
          </p>
        </div>

        <div className="relative grid grid-cols-2 gap-px overflow-hidden rounded-tl-3xl bg-white/10">
          <div className="bg-[#1f2a44] p-8">
            <p className="font-bk-display text-2xl font-medium text-[#f3d691]">Bestari Kids</p>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#f2b49f]">Seni · Cerita · Budaya</p>
            <p className="mt-3 text-xs leading-relaxed text-[#b9c2d6]">Majalah digital seni, sastra, dan budaya anak — sepuluh rubrik karya peserta.</p>
          </div>
          <div className="bg-[#14120f] p-8">
            <p className="font-sb-display text-2xl font-medium text-[#d0af62]">Swara Bestari</p>
            <p className="mt-1 font-sb-sans text-[11px] font-semibold uppercase tracking-[0.22em] text-[#a99a7c]">Suara yang Menjaga Ingatan</p>
            <p className="mt-3 font-sb-body text-xs leading-relaxed text-[#a99a7c]">Majalah digital seni, kebudayaan, dan pemikiran — enam rubrik.</p>
          </div>
        </div>
      </section>

      {/* Panel kanan — formulir */}
      <section className="flex items-center justify-center bg-[#fbf7f0] px-6 py-16">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#a63d28]">Adm Bestari</p>
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a63d28]">Masuk ke ruang kerja</p>
          <h2 className="font-bk-display mt-2 text-3xl font-semibold text-[#1f2a44]">Selamat datang kembali</h2>
          <p className="mt-2 text-sm text-[#5b6478]">Gunakan akun super admin atau staf keuangan yang terdaftar.</p>

          <LoginForm />

          <div className="mt-8 rounded-xl border border-dashed border-[#1f2a44]/20 bg-white/60 p-4 text-xs leading-relaxed text-[#5b6478]">
            <p className="font-bold text-[#1f2a44]">Akun bawaan (dapat diganti di menu Pengaturan → Pengguna)</p>
            <p className="mt-1">
              Super Admin — <code className="rounded bg-[#1f2a44]/8 px-1.5 py-0.5 font-semibold text-[#1f2a44]">admin</code> /{" "}
              <code className="rounded bg-[#1f2a44]/8 px-1.5 py-0.5 font-semibold text-[#1f2a44]">admin123</code>
            </p>
            <p>
              Admin Keuangan — <code className="rounded bg-[#1f2a44]/8 px-1.5 py-0.5 font-semibold text-[#1f2a44]">keuangan</code> /{" "}
              <code className="rounded bg-[#1f2a44]/8 px-1.5 py-0.5 font-semibold text-[#1f2a44]">keuangan123</code>
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] text-[#5f6a7d]">
            <Link href="/" className="underline decoration-dotted underline-offset-4 hover:text-[#1f2a44]">
              Kembali ke beranda aplikasi
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
