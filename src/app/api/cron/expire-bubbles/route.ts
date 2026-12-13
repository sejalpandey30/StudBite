import { NextRequest, NextResponse } from "next/server";
import { getDemoDb } from "@/lib/data/demo-store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin.rpc("expire_stale_bubbles");
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({
      ok: true,
      mode: "live",
      expiredCount: data ?? 0,
      timestamp: new Date().toISOString(),
    });
  }

  const db = getDemoDb();
  const now = Date.now();
  let expiredCount = 0;
  for (const b of db.bubbles) {
    if (
      (b.status === "open" || b.status === "threshold_met") &&
      new Date(b.expiresAt).getTime() < now
    ) {
      b.status = "expired";
      expiredCount += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    mode: "demo",
    expiredCount,
    timestamp: new Date().toISOString(),
  });
}
