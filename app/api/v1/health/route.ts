import { apiError, apiSuccess } from "@/lib/api";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return apiSuccess({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
