import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  addGroceryRequestRecord,
  addPantryItemRecord,
  adjustPantryItemQuantity,
  getPantryAndGroceryData,
  getRepoContext,
} from "@/lib/data/repository";
import { detectLowStockPantryItems } from "@/lib/matching/pantry-coordinator";
import { swiggyMcpAdapter } from "@/lib/swiggy-mcp/adapter";

const updatePantrySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_pantry_item"),
    itemName: z.string().min(2),
    category: z.string().default("Staples"),
    quantity: z.number().positive(),
    unit: z.string().default("unit"),
    lowStockThreshold: z.number().nonnegative().default(1),
    estimatedUnitCost: z.number().nonnegative().default(40),
    sharedWithCount: z.number().int().min(1).max(10).default(2),
  }),
  z.object({
    action: z.literal("adjust_quantity"),
    pantryItemId: z.string(),
    delta: z.number(),
  }),
  z.object({
    action: z.literal("add_grocery_request"),
    itemName: z.string().min(2),
    quantity: z.number().int().positive().default(1),
    estimatedPrice: z.number().positive(),
    swiggyProductId: z.string().optional(),
  }),
]);

export async function GET(req: NextRequest) {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = req.nextUrl.searchParams.get("q") ?? "";
  const [{ pantry, groceryRequests }, instamartResult] = await Promise.all([
    getPantryAndGroceryData(ctx),
    swiggyMcpAdapter.searchInstamartProducts({ query }),
  ]);

  return NextResponse.json({
    pantry,
    lowStockItems: detectLowStockPantryItems(pantry.items),
    groceryRequests,
    instamartCatalog: instamartResult,
  });
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getRepoContext();
    if (ctx.mode === "live" && !ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = updatePantrySchema.parse(body);

    if (parsed.action === "add_pantry_item") {
      const item = await addPantryItemRecord(ctx, parsed);
      return NextResponse.json({ ok: true, item }, { status: 201 });
    }

    if (parsed.action === "adjust_quantity") {
      const item = await adjustPantryItemQuantity(
        ctx,
        parsed.pantryItemId,
        parsed.delta
      );
      if (!item) {
        return NextResponse.json(
          { error: "Pantry item not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, item });
    }

    const request = await addGroceryRequestRecord(ctx, parsed);
    return NextResponse.json({ ok: true, request }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Pantry update failed" },
      { status: 400 }
    );
  }
}
