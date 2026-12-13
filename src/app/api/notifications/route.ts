import { NextRequest, NextResponse } from "next/server";
import {
  getNotificationsList,
  getRepoContext,
  markNotificationsRead,
} from "@/lib/data/repository";

export async function GET() {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const notifications = await getNotificationsList(ctx);
  return NextResponse.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { id?: string };
  await markNotificationsRead(ctx, body.id);
  const notifications = await getNotificationsList(ctx);

  return NextResponse.json({
    ok: true,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  });
}
