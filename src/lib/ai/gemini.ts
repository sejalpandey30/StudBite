import { GoogleGenAI } from "@google/genai";
import type {
  CoordinatedDemandOpportunity,
  DemandBubble,
  MealMatchResult,
  MoneyMapSummary,
  PantryItem,
  StudentProfile,
} from "@/types";

const MODEL_ID = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

async function generateTextWithGemini(prompt: string): Promise<string | null> {
  const client = getGeminiClient();
  if (!client) return null;

  try {
    const interaction = await client.interactions.create({
      model: MODEL_ID,
      input: prompt,
    });
    const text = (interaction as { output_text?: string }).output_text;
    return text?.trim() || null;
  } catch (err) {
    console.warn("Gemini interaction fallback triggered:", err);
    return null;
  }
}

export async function generateMealMatchSummary(params: {
  profile: StudentProfile;
  budget: number;
  hungerLevel: string;
  results: MealMatchResult[];
}): Promise<{ summary: string; aiPowered: boolean }> {
  const { profile, budget, hungerLevel, results } = params;
  const top = results.slice(0, 3);

  if (top.length === 0) {
    return {
      summary: `No meals matched under ₹${budget} with your strict dietary filter. Try increasing your budget slightly or broadening your meal period.`,
      aiPowered: false,
    };
  }

  const prompt = [
    "You are StudBite's MealMatch nutrition and budget advisor for college students.",
    "STRICT RULE: Only reference exact numbers and items provided below. Never invent prices, discounts, or restaurants.",
    `Student: ${profile.fullName}, dietary preferences: ${profile.dietaryPreferences.join(", ")}, hunger: ${hungerLevel}, budget: ₹${budget}.`,
    "Top deterministic MealMatch results:",
    ...top.map(
      (r, idx) =>
        `${idx + 1}. ${r.menuItem.itemName} (${r.restaurant.name}) — Food ₹${r.cost.foodCost}, Est. Payable ₹${r.cost.estimatedTotal}, VFM Score ${r.vfmScore}/100, Portion: ${r.menuItem.portionSizeLabel}, Active Bubble Members: ${r.matchingBubbleMembers ?? 0}`
    ),
    "Write 2 crisp sentences explaining the #1 recommendation and whether a nearby campus bubble can reduce delivery overhead.",
  ].join("\n");

  const aiText = await generateTextWithGemini(prompt);
  if (aiText) {
    return { summary: aiText, aiPowered: true };
  }

  const best = top[0];
  return {
    summary: `Top pick: ${best.menuItem.itemName} at ₹${best.cost.estimatedTotal} estimated payable (VFM ${best.vfmScore}/100). ${best.explanation}`,
    aiPowered: false,
  };
}

export async function generateMoneyMapAiInsight(
  summary: MoneyMapSummary
): Promise<{ insight: string; aiPowered: boolean }> {
  const prompt = [
    "You are StudBite's MoneyMap student finance coach.",
    "STRICT RULE: Use only the exact rupee figures below. Distinguish estimated vs verified savings accurately.",
    `Monthly spent: ₹${summary.monthlySpent} of ₹${summary.budget.monthlyLimit} budget (Remaining: ₹${summary.monthlyRemaining}).`,
    `Food: ₹${summary.foodVsGrocery.food}, Groceries: ₹${summary.foodVsGrocery.grocery}.`,
    `Individual order share: ${summary.individualVsGroup.individualSharePct}%.`,
    `Verified savings: ₹${summary.verifiedSavingsTotal}, Estimated savings: ₹${summary.estimatedSavingsTotal}.`,
    "Write 2 concise, practical sentences of student spending insight without overpromising discounts.",
  ].join("\n");

  const aiText = await generateTextWithGemini(prompt);
  if (aiText) {
    return { insight: aiText, aiPowered: true };
  }

  return { insight: summary.aiInsight, aiPowered: false };
}

export async function runStudBiteAssistant(params: {
  message: string;
  profile: StudentProfile;
  moneyMap: MoneyMapSummary;
  bubbles: DemandBubble[];
  pantryItems: PantryItem[];
  coordinatedDemand: CoordinatedDemandOpportunity;
}): Promise<{ reply: string; aiPowered: boolean }> {
  const { message, profile, moneyMap, bubbles, pantryItems, coordinatedDemand } =
    params;

  const lowStock = pantryItems
    .filter((i) => i.quantity <= i.lowStockThreshold)
    .map((i) => `${i.itemName} (${i.quantity} ${i.unit})`);

  const activeBubblesSummary = bubbles
    .slice(0, 4)
    .map(
      (b) =>
        `${b.title} at ${b.restaurantName} (${b.campusZoneName}, ${b.currentMembers}/${b.targetMembers} students, ₹${b.totalFoodValue} pool)`
    );

  const prompt = [
    "You are the StudBite Campus Intelligence Assistant.",
    "STRICT RULE: Ground every answer in the verified context below. Never fabricate live Swiggy offers or merge Food and Instamart carts.",
    `Student: ${profile.fullName} | Zone ID: ${profile.campusZoneId} | Diet: ${profile.dietaryPreferences.join(", ")}`,
    `Budget Remaining — Daily: ₹${moneyMap.dailyRemaining}, Weekly: ₹${moneyMap.weeklyRemaining}, Monthly: ₹${moneyMap.monthlyRemaining}`,
    `Active Campus Bubbles: ${activeBubblesSummary.join(" | ") || "None"}`,
    `Low-stock Pantry Items: ${lowStock.join(", ") || "None"}`,
    `Coordinated Food+Instamart Window: Food subtotal ₹${coordinatedDemand.foodCartEstimate.subtotal}, Instamart subtotal ₹${coordinatedDemand.instamartCartEstimate.subtotal} (separate carts).`,
    `Cook-vs-Order options: ${coordinatedDemand.cookVsOrderSuggestions.map((c) => `${c.title} (₹${c.estimatedCookCost} vs ₹${c.comparableOrderCost})`).join(", ") || "None"}`,
    `User question: ${message}`,
    "Give a helpful, structured, concise reply in 3-5 sentences using ₹ for currency.",
  ].join("\n");

  const aiText = await generateTextWithGemini(prompt);
  if (aiText) {
    return { reply: aiText, aiPowered: true };
  }

  // Deterministic context-grounded fallback
  const lower = message.toLowerCase();
  if (lower.includes("pantry") || lower.includes("cook") || lower.includes("grocer")) {
    const cookTip = coordinatedDemand.cookVsOrderSuggestions[0];
    return {
      reply: `Your shared pantry currently shows low stock on ${lowStock.join(", ") || "no critical items"}. ${
        cookTip
          ? `You can make ${cookTip.title} for ~₹${cookTip.estimatedCookCost} instead of ordering (~₹${cookTip.comparableOrderCost}, saving ~₹${cookTip.savings}). `
          : ""
      }There are ${coordinatedDemand.groceryRequestCount} open Instamart requests in ${coordinatedDemand.zoneName} running alongside ${coordinatedDemand.foodBubbleCount} food bubbles (separate checkouts).`,
      aiPowered: false,
    };
  }

  if (lower.includes("budget") || lower.includes("spend") || lower.includes("money")) {
    return {
      reply: `You have spent ₹${moneyMap.monthlySpent} this month (₹${moneyMap.monthlyRemaining} remaining from your ₹${moneyMap.budget.monthlyLimit} cap), with ₹${moneyMap.dailyRemaining} left for today. ${moneyMap.aiInsight}`,
      aiPowered: false,
    };
  }

  return {
    reply: `You have ₹${moneyMap.dailyRemaining} remaining in today's budget and ₹${moneyMap.weeklyRemaining} this week. Right now, ${
      bubbles[0]
        ? `"${bubbles[0].title}" at ${bubbles[0].restaurantName} has ${bubbles[0].currentMembers} students interested in ${bubbles[0].campusZoneName}`
        : "no bubbles are open yet"
    }. Try MealMatch for a budget-ranked meal or join an active bubble to keep delivery fees down.`,
    aiPowered: false,
  };
}
