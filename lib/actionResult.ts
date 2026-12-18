// ═══════════════════════════════════════════════════════════════
//  Hasil aksi terstruktur + unwrap di sisi klien.
//
//  Pada build produksi, Next.js menyamarkan pesan error server action
//  menjadi "An error occurred in the Server Components render…" sehingga
//  pengguna tidak pernah melihat alasan kegagalan (mis. "Nama kontak
//  wajib diisi"). Semua aksi dibungkus `act()` agar error dikembalikan
//  sebagai nilai { ok: false, error } yang bisa dibaca klien.
// ═══════════════════════════════════════════════════════════════

export type ActionResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/** Bungkus body aksi server. Mengembalikan data atau pesan error yang aman dikirim ke klien. */
export async function act<T>(fn: () => Promise<T> | T): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: errorMessageOf(err) };
  }
}

export function errorMessageOf(err: unknown): string {
  if (typeof err === "string") return err;
  if (err && typeof err === "object") {
    const anyErr = err as { digest?: unknown; message?: unknown };
    // Error dari redirect()/notFound() Next.js harus dilempar ulang, bukan ditangkap
    const digest = typeof anyErr.digest === "string" ? anyErr.digest : "";
    if (digest.includes("NEXT_REDIRECT") || digest.includes("NEXT_NOT_FOUND") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK")) {
      throw err;
    }
    if (typeof anyErr.message === "string" && anyErr.message && !anyErr.message.startsWith("An error occurred in the Server Components render")) {
      return anyErr.message;
    }
    if (digest) return `Terjadi kesalahan (kode ${digest}). Coba lagi atau hubungi admin.`;
  }
  return "Terjadi kesalahan tak terduga. Coba lagi.";
}

/**
 * Helper sisi klien: buka hasil `ActionResult`.
 * Mengembalikan data bila sukses; melempar Error dengan pesan asli bila gagal,
 * sehingga pola `try { await unwrap(action(...)) } catch (e) { setError(e.message) }` tetap bekerja.
 */
export async function unwrap<T>(res: Promise<ActionResult<T>> | ActionResult<T>): Promise<T> {
  const r = await res;
  if (r && typeof r === "object" && "ok" in (r as object)) {
    const result = r as ActionResult<T>;
    if (result.ok) return result.data;
    throw new Error(result.error || "Terjadi kesalahan.");
  }
  // Toleransi bila aksi lama mengembalikan nilai langsung
  return r as unknown as T;
}
