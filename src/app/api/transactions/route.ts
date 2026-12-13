import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getRepoContext,
  recordTransactionAndSavings,
} from "@/lib/data/repository";

const createTxSchema = z.object({
  orderType: z.enum(["food", "grocery"]).default("food"),
  orderMode: z.enum(["individual", "group"]).default("group"),
  restaurantOrStore: z.string().min(2),
  category: z.string().min(2).default("Dinner"),
  amount: z.number().positive(),
  feeAmount: z.number().nonnegative().default(0),
  bubbleId: z.string().optional(),
  notes: z.string().optional(),
  estimatedSaving: z.number().nonnegative().optional(),
  verifiedSaving: z.number().nonnegative().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await getRepoContext();
    if (ctx.mode === "live" && !ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = createTxSchema.parse(body);

    const tx = await recordTransactionAndSavings(ctx, parsed);
    return NextResponse.json({ ok: true, transaction: tx }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Transaction error" },
      { status: 400 }
    );
  }
}
