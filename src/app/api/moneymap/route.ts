import { NextResponse } from "next/server";
import { generateMoneyMapAiInsight } from "@/lib/ai/gemini";
import { computeMoneyMapSummary } from "@/lib/calculations/moneymap";
import { getMoneyMapRecords, getRepoContext } from "@/lib/data/repository";

export async function GET() {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { transactions, budget, savingsLedger } = await getMoneyMapRecords(ctx);
  const summary = computeMoneyMapSummary({
    transactions,
    budget,
    savingsLedger,
  });

  const ai = await generateMoneyMapAiInsight(summary);

  return NextResponse.json({
    ...summary,
    aiInsight: ai.insight,
    aiPowered: ai.aiPowered,
  });
}
