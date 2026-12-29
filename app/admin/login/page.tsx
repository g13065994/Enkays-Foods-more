import { redirect } from "next/navigation";
import { requireUser } from "@/lib/permissions";
import { AdminLoginForm } from "./LoginForm";

export const metadata = { title: "Admin sign in", robots: { index: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string | string[] }> }) {
  if (await requireUser().catch(() => null)) redirect("/admin/dashboard");
  const { callbackUrl } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-enkays-800 px-4">
      <AdminLoginForm callbackUrl={Array.isArray(callbackUrl) ? callbackUrl[0] : callbackUrl} />
    </main>
  );
}
