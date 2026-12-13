import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getRepoContext,
  joinOrLeaveBubbleRecord,
} from "@/lib/data/repository";

const joinBubbleSchema = z.object({
  action: z.enum(["join", "leave", "update_items"]).default("join"),
  individualBudget: z.number().positive().default(150),
  menuItemId: z.string().optional(),
  quantity: z.number().int().min(1).max(10).default(1),
  status: z.enum(["interested", "committed"]).default("committed"),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ bubbleId: string }> }
) {
  try {
    const ctx = await getRepoContext();
    if (ctx.mode === "live" && !ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { bubbleId } = await context.params;
    const body = await req.json();
    const parsed = joinBubbleSchema.parse(body);

    const bubble = await joinOrLeaveBubbleRecord(ctx, bubbleId, parsed);
    if (!bubble) {
      return NextResponse.json({ error: "Bubble not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, bubble });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to join bubble" },
      { status: 400 }
    );
  }
}
