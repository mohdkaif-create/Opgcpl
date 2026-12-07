import { NextResponse } from "next/server";
import service from "../../../../service.mjs";

export const dynamic = "force-dynamic";

/**
 * Scheduled billing entry point. An external scheduler calls it with
 * `x-cron-secret: $CRON_SECRET`; the secret comes from the service's
 * platform variable, never from a file.
 */
export async function POST(request: Request) {
  const provided = request.headers.get("x-cron-secret") ?? "";
  const { cronSecret } = service.input();

  if (provided !== cronSecret.expose()) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { db } = service.load();
  const totals = await db.client.orm.public.Project.aggregate((a) => ({
    total: a.count(),
  }));

  return NextResponse.json({
    ok: true,
    message: "Billing run completed.",
    projects: totals.total,
    ranAt: new Date().toISOString(),
  });
}
