"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { SITE_NAME } from "@/lib/constants";

function safeCallbackUrl(value?: string) {
  if (!value || !value.startsWith("/admin")) {
    return "/admin/dashboard";
  }
  return value;
}

export function AdminLoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);

    try {
      const result = await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirect: false,
      });

      if (result?.error) {
        toast.error("Wrong email or password. After 8 wrong tries, wait 15 minutes.");
        return;
      }

      router.push(safeCallbackUrl(callbackUrl));
      router.refresh();
    } catch {
      toast.error("Couldn't sign in. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-sm rounded-xl border border-ink-100 bg-white p-8 shadow-sm"
    >
      <h1 className="text-xl font-extrabold text-enkays-800">{SITE_NAME} admin</h1>
      <p className="mt-1 text-sm text-ink-500">Sign in to manage the shop.</p>

      <label htmlFor="email" className="mt-6 block text-sm font-medium">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        className="mt-1 w-full rounded-lg border border-ink-100 px-3 py-2 text-sm outline-enkays-500"
      />

      <label htmlFor="password" className="mt-4 block text-sm font-medium">Password</label>
      <input
        id="password"
        name="password"
        type={show ? "text" : "password"}
        required
        autoComplete="current-password"
        className="mt-1 w-full rounded-lg border border-ink-100 px-3 py-2 text-sm outline-enkays-500"
      />

      <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 w-full rounded-md bg-enkays-700 py-3 font-bold text-white disabled:opacity-60"
      >
        {loading ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
