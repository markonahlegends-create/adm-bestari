"use server";

import { redirect } from "next/navigation";
import { authenticate, setSessionCookie, clearSessionCookie } from "@/lib/auth";
import { logActivity, run } from "@/lib/db";

export async function loginAction(_prev: { error?: string } | null, formData: FormData) {
  const username = String(formData.get("username") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!username || !password) return { error: "Username dan kata sandi wajib diisi." };
  const user = await authenticate(username, password);
  if (!user) return { error: "Username atau kata sandi salah." };
  await setSessionCookie({ id: user.id, username: user.username, name: user.name, role: user.role });
  await run("UPDATE users SET last_login = ? WHERE id = ?", new Date().toISOString(), user.id);
  await logActivity(user.username, "login", "Masuk ke aplikasi");
  redirect("/dashboard");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
