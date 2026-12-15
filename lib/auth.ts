import crypto from "node:crypto";
import { cookies } from "next/headers";
import { get } from "./db";
import { verifyPassword } from "./db";

// Sesi ditandatangani HMAC-SHA256: payload base64url + signature
const COOKIE_NAME = "adm_bestari_session";
const SECRET = process.env.AUTH_SECRET || process.env.ADMIN_SECRET || "adm-bestari-dev-secret-ganti-di-produksi";

export interface SessionUser {
  id: number;
  username: string;
  name: string;
  role: "super_admin" | "admin" | "staff";
  exp: number;
}

function sign(data: string): string {
  return crypto.createHmac("sha256", SECRET).update(data).digest("base64url");
}

export function createToken(user: Omit<SessionUser, "exp">): string {
  const payload: SessionUser = { ...user, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function parseToken(token: string | undefined | null): SessionUser | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionUser;
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: Omit<SessionUser, "exp">) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, createToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  return parseToken(token);
}

export async function requireSession(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHORIZED");
  return s;
}

export async function authenticate(username: string, password: string): Promise<SessionUser | null> {
  const row = await get<{ id: number; username: string; password_hash: string; name: string; role: string; active: number }>(
    "SELECT id, username, password_hash, name, role, active FROM users WHERE username = ?",
    username.trim().toLowerCase()
  );
  if (!row || !row.active) return null;
  if (!verifyPassword(password, row.password_hash)) return null;
  return { id: row.id, username: row.username, name: row.name, role: row.role as SessionUser["role"], exp: 0 };
}

export function isSuperAdmin(user: SessionUser | null): boolean {
  return user?.role === "super_admin";
}
