import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runStudBiteAssistant } from "@/lib/ai/gemini";
import { computeMoneyMapSummary } from "@/lib/calculations/moneymap";
import {
  getActiveBubbles,
  getMoneyMapRecords,
  getPantryAndGroceryData,
  getRepoContext,
  getStudentWorkspaceData,
} from "@/lib/data/repository";
import { buildCoordinatedDemandOpportunity } from "@/lib/matching/pantry-coordinator";
import { checkRateLimit } from "@/lib/security/rate-limit";

const assistantSchema = z.object({
  message: z.string().min(1).max(1000),
});

export async function POST(req: NextRequest) {
  try {
    const ctx = await getRepoContext();
    if (ctx.mode === "live" && !ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = checkRateLimit({
      key: `assistant:${ctx.userId || "anon"}`,
      limit: 20,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Try again in ${rate.resetInSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = assistantSchema.parse(body);

    const [
      { profile, zones },
      bubbles,
      { pantry, groceryRequests },
      { transactions, budget, savingsLedger },
    ] = await Promise.all([
      getStudentWorkspaceData(ctx),
      getActiveBubbles(ctx),
      getPantryAndGroceryData(ctx),
      getMoneyMapRecords(ctx),
    ]);

    const moneyMap = computeMoneyMapSummary({
      transactions,
      budget,
      savingsLedger,
    });

    const coordinatedDemand = buildCoordinatedDemandOpportunity({
      collegeId: profile.collegeId,
      campusZoneId: profile.campusZoneId,
      zones,
      bubbles,
      groceryRequests,
      pantryItems: pantry.items,
    });

    const result = await runStudBiteAssistant({
      message: parsed.message,
      profile,
      moneyMap,
      bubbles,
      pantryItems: pantry.items,
      coordinatedDemand,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Assistant error" },
      { status: 400 }
    );
  }
}
