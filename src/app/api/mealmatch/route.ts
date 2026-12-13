import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateMealMatchSummary } from "@/lib/ai/gemini";
import { rankMealMatches } from "@/lib/calculations/mealmatch";
import {
  getActiveBubbles,
  getCatalogData,
  getRepoContext,
  getStudentWorkspaceData,
} from "@/lib/data/repository";
import { checkRateLimit } from "@/lib/security/rate-limit";

const mealMatchSchema = z.object({
  budget: z.number().min(40).max(2000).default(150),
  mealPeriod: z
    .enum(["breakfast", "lunch", "snacks", "dinner", "late_night"])
    .default("dinner"),
  dietaryPreference: z
    .enum(["veg", "non_veg", "vegan", "jain", "egg", "any"])
    .default("veg"),
  hungerLevel: z.enum(["low", "medium", "high"]).default("high"),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await getRepoContext();
    if (ctx.mode === "live" && !ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = checkRateLimit({
      key: `mealmatch:${ctx.userId || "anon"}`,
      limit: 30,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Too many requests. Retry in ${rate.resetInSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = mealMatchSchema.parse(body);

    const [{ profile }, { restaurants, menuItems }, bubbles] = await Promise.all([
      getStudentWorkspaceData(ctx),
      getCatalogData(ctx),
      getActiveBubbles(ctx),
    ]);

    const results = rankMealMatches({
      query: {
        budget: parsed.budget,
        mealPeriod: parsed.mealPeriod,
        dietaryPreference: parsed.dietaryPreference,
        hungerLevel: parsed.hungerLevel,
        tasteTags: profile.tasteTags,
      },
      menuItems,
      restaurants,
      openBubbles: bubbles,
    });

    const aiSummary = await generateMealMatchSummary({
      profile,
      budget: parsed.budget,
      hungerLevel: parsed.hungerLevel,
      results,
    });

    return NextResponse.json({
      results,
      aiSummary: aiSummary.summary,
      aiPowered: aiSummary.aiPowered,
      weightsNote:
        "Prototype VFM weights: 30% Affordability, 25% Portion, 20% Taste, 15% Rating, 10% Dietary.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "MealMatch query failed" },
      { status: 400 }
    );
  }
}
