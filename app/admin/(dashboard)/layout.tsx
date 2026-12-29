import { redirect } from "next/navigation";
import { Sidebar } from "@/components/admin/Sidebar";
import { signOut } from "@/lib/auth";
import { requireUser } from "@/lib/permissions";

export const metadata = { title: "Admin", robots: { index: false } };

async function logout() {
  "use server";
  await signOut({ redirectTo: "/admin/login" });
}

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser().catch(() => null);
  if (!user) redirect("/admin/login");
  return (
    <div className="min-h-screen bg-ink-100 md:flex">
      <Sidebar>
        <form action={logout}><button className="w-full rounded-md px-3 py-2 text-left text-ink-700 hover:bg-ink-100">Sign out</button></form>
        <p className="hidden px-3 pt-2 text-xs text-ink-500 md:block">{user.name}<br />{user.role.replace("_", " ").toLowerCase()}</p>
      </Sidebar>
      <main className="min-w-0 flex-1 p-4 md:p-6"><div className="mx-auto max-w-5xl space-y-4">{children}</div></main>
    </div>
  );
}
