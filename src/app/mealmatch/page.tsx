"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Sparkles, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { formatRupees } from "@/lib/utils";
import type {
  DietaryPreference,
  HungerLevel,
  MealMatchResult,
  MealPeriod,
} from "@/types";

const BUDGET_PRESETS = [120, 150, 200, 250];

export default function MealMatchPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [budget, setBudget] = useState(150);
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>("dinner");
  const [dietaryPreference, setDietaryPreference] = useState<
    DietaryPreference | "any"
  >("veg");
  const [hungerLevel, setHungerLevel] = useState<HungerLevel>("high");
  const [results, setResults] = useState<MealMatchResult[]>([]);
  const [aiSummary, setAiSummary] = useState("");
  const [aiPowered, setAiPowered] = useState(false);
  const [weightsNote, setWeightsNote] = useState("");
  const [loading, setLoading] = useState(true);

  async function runSearch(e?: React.FormEvent, overrideBudget?: number) {
    if (e) e.preventDefault();
    setLoading(true);
    const activeBudget = overrideBudget ?? budget;
    const res = await fetch("/api/mealmatch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        budget: Number(activeBudget),
        mealPeriod,
        dietaryPreference,
        hungerLevel,
      }),
    });
    const data = await res.json();
    setResults(data.results ?? []);
    setAiSummary(data.aiSummary ?? "");
    setAiPowered(Boolean(data.aiPowered));
    setWeightsNote(data.weightsNote ?? "");
    setLoading(false);
  }

  useEffect(() => {
    runSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleStartBubble(item: MealMatchResult) {
    const res = await fetch("/api/bubbles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: item.restaurant.id,
        mealPeriod,
        title: `${mealPeriod.charAt(0).toUpperCase() + mealPeriod.slice(1)} Pool · ${item.menuItem.itemName}`,
        individualBudget: Number(budget),
        selectedItemId: item.menuItem.id,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      showToast(`Started bubble for ${item.restaurant.name}!`);
      router.push(`/campus/${data.bubble.id}`);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-saffron-600">
              MealMatch · AI Satisfaction Engine
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">
              Meals That Actually Fit Your Budget
            </h1>
            <p className="text-sm text-muted">
              Deterministic cost calculation (food + delivery + platform +
              packaging + tax − discount) paired with Value-for-Money scoring.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {BUDGET_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setBudget(preset);
                  runSearch(undefined, preset);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                  budget === preset
                    ? "bg-saffron-500 text-white shadow-sm"
                    : "border border-stone-200 bg-white text-stone-700 hover:border-saffron-300"
                }`}
              >
                ₹{preset}
              </button>
            ))}
          </div>
        </div>

        {/* Progressive Filter Bar */}
        <form
          onSubmit={(e) => runSearch(e)}
          className="grid grid-cols-1 gap-3.5 rounded-3xl border border-stone-200 bg-white p-5 shadow-card sm:grid-cols-2 lg:grid-cols-5"
        >
          <div>
            <label className="text-xs font-semibold text-stone-700">
              Budget (₹)
            </label>
            <input
              type="number"
              min={60}
              max={1000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-700">
              Meal Period
            </label>
            <select
              value={mealPeriod}
              onChange={(e) => setMealPeriod(e.target.value as MealPeriod)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              <option value="dinner">Dinner</option>
              <option value="lunch">Lunch</option>
              <option value="breakfast">Breakfast</option>
              <option value="snacks">Snacks</option>
              <option value="late_night">Late Night</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-700">
              Dietary
            </label>
            <select
              value={dietaryPreference}
              onChange={(e) =>
                setDietaryPreference(
                  e.target.value as DietaryPreference | "any"
                )
              }
              className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              <option value="veg">Vegetarian</option>
              <option value="non_veg">Non-Vegetarian</option>
              <option value="egg">Eggetarian</option>
              <option value="any">Any</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-stone-700">
              Hunger Level
            </label>
            <select
              value={hungerLevel}
              onChange={(e) => setHungerLevel(e.target.value as HungerLevel)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              <option value="high">High (Full Meal)</option>
              <option value="medium">Moderate</option>
              <option value="low">Light</option>
            </select>
          </div>
          <div className="flex items-end sm:col-span-2 lg:col-span-1">
            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] w-full rounded-xl bg-saffron-500 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-saffron-600"
            >
              {loading ? "Scoring..." : "Find Best Meals"}
            </button>
          </div>
        </form>

        {/* AI Recommendation Banner */}
        {aiSummary && (
          <div className="rounded-3xl border border-saffron-200 bg-saffron-50/70 p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-saffron-700">
                <Sparkles className="h-4 w-4" />
                {aiPowered
                  ? "Gemini 4 Recommendation"
                  : "Deterministic MealMatch Explanation"}
              </span>
              <span className="text-[11px] text-stone-600">{weightsNote}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink">{aiSummary}</p>
          </div>
        )}

        {/* Ranked Meal Results */}
        {loading ? (
          <CardGridSkeleton count={3} />
        ) : (
          <div className="space-y-4">
            {results.map((r, idx) => (
              <div
                key={r.menuItem.id}
                className="group overflow-hidden rounded-3xl border border-stone-200 bg-white p-4 shadow-card transition hover:border-saffron-300 hover:shadow-elevated sm:p-5"
              >
                <div className="flex flex-col gap-5 md:flex-row">
                  <MediaThumb
                    src={r.menuItem.imageUrl}
                    alt={r.menuItem.itemName}
                    aspect="aspect-[16/10] md:aspect-[4/3]"
                    className="w-full shrink-0 md:w-52"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-stone-900 px-2.5 py-0.5 text-xs font-bold text-white">
                            #{idx + 1}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              r.fitsBudget
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {r.fitsBudget
                              ? `Fits ₹${budget} (${formatRupees(r.budgetMargin)} spare)`
                              : `${formatRupees(Math.abs(r.budgetMargin))} over budget`}
                          </span>
                          <SourceBadge source={r.menuItem.dataSource} />
                        </div>
                        <h2 className="mt-2 text-lg font-bold text-ink">
                          {r.menuItem.itemName}
                        </h2>
                        <p className="text-xs font-semibold text-saffron-600">
                          {r.restaurant.name} · ★ {r.menuItem.rating} ·{" "}
                          {r.menuItem.portionSizeLabel}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {r.menuItem.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 self-start">
                        <div className="rounded-2xl bg-canvas px-4 py-2.5 text-right">
                          <p className="text-[11px] text-muted">Est. Payable</p>
                          <p className="tabular-nums text-2xl font-extrabold text-ink">
                            {formatRupees(r.cost.estimatedTotal)}
                          </p>
                          <p className="tabular-nums text-[11px] text-muted">
                            Food {formatRupees(r.cost.foodCost)}
                          </p>
                        </div>
                        <ScoreRing score={r.vfmScore} size={64} />
                      </div>
                    </div>

                    {/* Cost & Score Breakdown */}
                    <div className="mt-4 grid gap-3 border-t border-stone-100 pt-4 text-xs lg:grid-cols-2">
                      <div className="rounded-2xl bg-canvas p-3.5 text-stone-700">
                        <p className="font-bold text-ink">
                          Transparent Cost Breakdown
                        </p>
                        <p className="mt-1 tabular-nums">
                          Food {formatRupees(r.cost.foodCost)} + Delivery{" "}
                          {formatRupees(r.cost.deliveryFee)} + Platform{" "}
                          {formatRupees(r.cost.platformFee)} + Packaging{" "}
                          {formatRupees(r.cost.packagingFee)} + Tax{" "}
                          {formatRupees(r.cost.taxes)} − Discount{" "}
                          {formatRupees(r.cost.discount)}
                        </p>
                        {r.cost.pooledEstimatedTotal !== undefined && (
                          <p className="mt-1.5 font-semibold text-emerald-700 tabular-nums">
                            Pooled estimate with active bubble:{" "}
                            {formatRupees(r.cost.pooledEstimatedTotal)} (est. ~
                            {formatRupees(r.cost.potentialPerPersonSaving ?? 0)}{" "}
                            drop)
                          </p>
                        )}
                      </div>

                      <div className="rounded-2xl bg-canvas p-3.5 text-stone-700">
                        <p className="font-bold text-ink">
                          Score Weights (0.30A + 0.25P + 0.20T + 0.15R + 0.10D)
                        </p>
                        <div className="mt-2 grid grid-cols-5 gap-1.5 text-center text-[11px]">
                          {[
                            { label: "Afford", val: r.scoreBreakdown.affordability },
                            { label: "Portion", val: r.scoreBreakdown.portion },
                            { label: "Taste", val: r.scoreBreakdown.taste },
                            { label: "Rating", val: r.scoreBreakdown.rating },
                            { label: "Diet", val: r.scoreBreakdown.dietary },
                          ].map((metric) => (
                            <div
                              key={metric.label}
                              className="rounded-lg bg-white px-1.5 py-1 shadow-xs"
                            >
                              <p className="text-[10px] text-muted">
                                {metric.label}
                              </p>
                              <p className="tabular-nums font-bold text-ink">
                                {metric.val}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-stone-600">{r.explanation}</p>
                      {r.matchingBubbleId ? (
                        <Link
                          href={`/campus/${r.matchingBubbleId}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <Users className="h-3.5 w-3.5" />
                          {r.matchingBubbleMembers} ordering here — Join Bubble{" "}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartBubble(r)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                        >
                          Start Bubble for {r.restaurant.name}{" "}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
