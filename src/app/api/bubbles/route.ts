import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createDemandBubbleRecord,
  getActiveBubbles,
  getCatalogData,
  getRepoContext,
  getStudentWorkspaceData,
} from "@/lib/data/repository";
import { matchDemandBubbles } from "@/lib/matching/demand-matcher";
import type { MealPeriod } from "@/types";

const createBubbleSchema = z.object({
  restaurantId: z.string().min(1),
  campusZoneId: z.string().optional(),
  mealPeriod: z
    .enum(["breakfast", "lunch", "snacks", "dinner", "late_night"])
    .default("dinner"),
  title: z.string().min(2).max(80),
  targetMembers: z.number().int().min(2).max(10).default(4),
  minThreshold: z.number().int().min(2).max(5).default(2),
  expiresInMinutes: z.number().int().min(5).max(120).default(20),
  isAnonymousSignal: z.boolean().default(false),
  individualBudget: z.number().positive().default(150),
  selectedItemId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ profile, zones }, { restaurants }, bubbles] = await Promise.all([
    getStudentWorkspaceData(ctx),
    getCatalogData(ctx),
    getActiveBubbles(ctx),
  ]);

  const { searchParams } = req.nextUrl;
  const restaurantId = searchParams.get("restaurantId") ?? undefined;
  const zoneId = searchParams.get("zoneId") ?? profile.campusZoneId;
  const mealPeriod =
    (searchParams.get("mealPeriod") as MealPeriod | null) ?? undefined;

  const recommendations = matchDemandBubbles({
    intent: {
      collegeId: profile.collegeId,
      campusZoneId: zoneId,
      restaurantId,
      mealPeriod,
    },
    bubbles,
    zones,
  });

  return NextResponse.json({
    recommendations,
    restaurants,
    zones,
    mode: ctx.mode,
  });
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getRepoContext();
    if (ctx.mode === "live" && !ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = createBubbleSchema.parse(body);
    const bubble = await createDemandBubbleRecord(ctx, parsed);
    return NextResponse.json({ ok: true, bubble }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid bubble payload" },
      { status: 400 }
    );
  }
}
