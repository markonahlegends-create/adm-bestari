"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);
  return (
    <form action={formAction} className="mt-8 space-y-4">
      {state?.error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
          {state.error}
        </div>
      )}
      <div>
        <label className="label" htmlFor="username">
          Username
        </label>
        <input id="username" name="username" className="input" autoComplete="username" placeholder="admin" required defaultValue="admin" />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Kata sandi
        </label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" placeholder="••••••••" required />
      </div>
      <button type="submit" className="btn btn-brand w-full" disabled={pending}>
        {pending ? "Memeriksa…" : "Masuk ke aplikasi"}
      </button>
    </form>
  );
}
