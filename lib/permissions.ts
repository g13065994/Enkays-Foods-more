import { auth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import type { Role } from "@prisma/client";

const ROLE_RANK: Record<Role, number> = { EDITOR: 1, ADMIN: 2, SUPER_ADMIN: 3 };

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new ApiError("UNAUTHENTICATED", "Your session has ended. Sign in again.", 401);
  // Read the account each time so a disabled user or changed role takes effect immediately.
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, role: true, active: true } });
  if (!user?.active) throw new ApiError("UNAUTHENTICATED", "This account can no longer sign in.", 401);
  return user;
}

export async function requireRole(minRole: Role) {
  const user = await requireUser();
  const role = user.role as Role;
  if (ROLE_RANK[role] < ROLE_RANK[minRole]) throw new ApiError("FORBIDDEN", "You do not have permission to perform this action", 403);
  return user;
}

export function hasRole(role: Role | undefined, minimumRole: Role) {
  return !!role && ROLE_RANK[role] >= ROLE_RANK[minimumRole];
}
