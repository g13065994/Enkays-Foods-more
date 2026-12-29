import { redirect } from "next/navigation";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { PageHeader } from "@/components/admin/ui";
import { checkRateLimit } from "@/lib/rate-limit";
import { db } from "@/lib/db";
import { hasRole, requireRole } from "@/lib/permissions";
import { toWhatsAppNumber } from "@/lib/utils";

const schema = z.object({
  whatsappNumber: z.string().trim().max(30).transform(toWhatsAppNumber).refine((v) => v === "" || (v.length >= 10 && v.length <= 15), "whatsapp"),
  phoneNumber: z.string().trim().max(30),
  supportEmail: z.union([z.literal(""), z.string().trim().email()]),
  orderPrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{1,6}$/),
});

async function save(formData: FormData) {
  "use server";
  const actor = await requireRole("ADMIN");
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/admin/settings?error=${String(parsed.error.issues[0].path[0])}`);
  const { orderPrefix, ...contact } = parsed.data;
  const data = { orderPrefix, whatsappNumber: contact.whatsappNumber || null, phoneNumber: contact.phoneNumber || null, supportEmail: contact.supportEmail || null };
  await db.siteSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  await db.auditLog.create({ data: { userId: actor.id, action: "UPDATE", resource: "SiteSettings", resourceId: "1", metadata: data } });
  redirect("/admin/settings?saved=1");
}

async function changePassword(formData: FormData) {
  "use server";
  const actor = await requireRole("EDITOR");
  if (!checkRateLimit(`password:${actor.id}`, 5, 15 * 60 * 1000).allowed) redirect("/admin/settings?error=tooMany");
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < 12 || next.length > 128) redirect("/admin/settings?error=short");
  if (next !== formData.get("confirm")) redirect("/admin/settings?error=mismatch");
  const user = await db.user.findUniqueOrThrow({ where: { id: actor.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(current, user.passwordHash))) redirect("/admin/settings?error=current");
  await db.user.update({ where: { id: actor.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  await db.auditLog.create({ data: { userId: actor.id, action: "PASSWORD", resource: "User", resourceId: actor.id } });
  redirect("/admin/settings?saved=password");
}

const ERRORS: Record<string, string> = {
  whatsappNumber: "Enter the WhatsApp number with 10 to 15 digits, for example 0803 123 4567.",
  supportEmail: "Enter a valid email address.",
  orderPrefix: "The order prefix is 1 to 6 letters or numbers.",
  phoneNumber: "That phone number is too long.",
  current: "Your current password is wrong.",
  short: "Use a new password of at least 12 characters.",
  mismatch: "The two new passwords don't match.",
  tooMany: "Too many tries. Wait 15 minutes.",
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const user = await requireRole("EDITOR");
  const canEdit = hasRole(user.role, "ADMIN");
  const [{ saved, error }, settings] = await Promise.all([searchParams, db.siteSettings.findUnique({ where: { id: 1 } })]);
  const field = (name: string, label: string, value: string | null | undefined, hint: string, type = "text") => (
    <label className="block text-sm font-bold">{label}
      <input name={name} type={type} defaultValue={value ?? ""} disabled={!canEdit} className="field mt-1 font-normal" />
      <span className="mt-1 block text-xs font-normal text-ink-500">{hint}</span>
    </label>
  );
  return (
    <div className="max-w-lg space-y-4">
      <PageHeader title="Store settings" />
      {saved && <p role="status" className="rounded-md bg-enkays-50 p-3 text-sm">{saved === "password" ? "Password changed." : "Settings saved."}</p>}
      {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{ERRORS[error] ?? "Check the form and try again."}</p>}
      <form action={save} className="panel space-y-4 p-5">
        {field("whatsappNumber", "WhatsApp number", settings?.whatsappNumber, "Customers send their orders to this number.", "tel")}
        {field("phoneNumber", "Phone number", settings?.phoneNumber, "Shown in the shop for calls.", "tel")}
        {field("supportEmail", "Support email", settings?.supportEmail, "Shown in the footer.", "email")}
        {field("orderPrefix", "Order number prefix", settings?.orderPrefix ?? "ENK", "For example ENK.")}
        {canEdit ? <button className="btn-green">Save settings</button> : <p className="text-sm text-ink-500">Only admins can change these.</p>}
      </form>
      <form action={changePassword} className="panel space-y-4 p-5">
        <h2 className="font-extrabold">Change your password</h2>
        {([["current", "Current password", "current-password"], ["next", "New password (12 characters or more)", "new-password"], ["confirm", "Repeat new password", "new-password"]] as const).map(([name, label, auto]) => (
          <label key={name} className="block text-sm font-bold">{label}<input name={name} type="password" required autoComplete={auto} className="field mt-1 font-normal" /></label>
        ))}
        <button className="btn-line">Change password</button>
      </form>
    </div>
  );
}
