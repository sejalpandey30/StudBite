import { NextRequest, NextResponse } from "next/server";
import {
  getActiveBubbles,
  getCatalogData,
  getRepoContext,
} from "@/lib/data/repository";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ bubbleId: string }> }
) {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { bubbleId } = await context.params;
  const [bubbles, { restaurants, menuItems }] = await Promise.all([
    getActiveBubbles(ctx),
    getCatalogData(ctx),
  ]);

  const bubble = bubbles.find((b) => b.id === bubbleId);
  if (!bubble) {
    return NextResponse.json({ error: "Bubble not found" }, { status: 404 });
  }

  const restaurant = restaurants.find((r) => r.id === bubble.restaurantId);
  const restMenu = menuItems.filter((m) => m.restaurantId === bubble.restaurantId);

  return NextResponse.json({
    bubble,
    restaurant,
    menuItems: restMenu,
  });
}
