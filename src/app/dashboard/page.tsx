"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock,
  PieChart,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { formatRupees, getMinutesRemaining } from "@/lib/utils";
import type {
  BubbleMatchRecommendation,
  CoordinatedDemandOpportunity,
  MealMatchResult,
  MoneyMapSummary,
  Restaurant,
  StudentProfile,
} from "@/types";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [bubbles, setBubbles] = useState<BubbleMatchRecommendation[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [meals, setMeals] = useState<MealMatchResult[]>([]);
  const [moneyMap, setMoneyMap] = useState<MoneyMapSummary | null>(null);
  const [pantryOpp, setPantryOpp] =
    useState<CoordinatedDemandOpportunity | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/profile").then((r) => r.json()),
      fetch("/api/bubbles").then((r) => r.json()),
      fetch("/api/mealmatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget: 150,
          mealPeriod: "dinner",
          dietaryPreference: "veg",
          hungerLevel: "high",
        }),
      }).then((r) => r.json()),
      fetch("/api/moneymap").then((r) => r.json()),
      fetch("/api/pantry/coordinate").then((r) => r.json()),
    ])
      .then(([profData, bubbleData, mealData, moneyData, pantryData]) => {
        setProfile(profData.profile);
        setBubbles(bubbleData.recommendations ?? []);
        setRestaurants(bubbleData.restaurants ?? []);
        setMeals(mealData.results ?? []);
        setMoneyMap(moneyData);
        setPantryOpp(pantryData.opportunity ?? null);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  const restaurantImageMap = new Map(
    restaurants.map((r) => [r.id, r.imageUrl])
  );

  return (
    <AppShell>
      <div className="space-y-6 animate-fade-in">
        {/* Welcome hero */}
        <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-saffron-600">
                Campus Feed · NIT Campus
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Hey {profile?.fullName?.split(" ")[0] ?? "Student"}, ready for
                dinner?
              </h1>
              <p className="mt-1 text-sm text-muted">
                {bubbles.length} active campus demand bubbles near your hostel
                zone right now.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Link
                href="/mealmatch"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-saffron-600"
              >
                <Sparkles className="h-3.5 w-3.5" /> Find ₹150 MealMatch
              </Link>
              <Link
                href="/campus"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-stone-50"
              >
                <Users className="h-3.5 w-3.5" /> Browse All Bubbles
              </Link>
            </div>
          </div>

          {/* Progressive KPI grid */}
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-stone-100 bg-canvas p-4">
              <p className="text-xs font-medium text-muted">Monthly Spent</p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-ink sm:text-2xl">
                {moneyMap ? formatRupees(moneyMap.monthlySpent) : "—"}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                {moneyMap
                  ? `${formatRupees(Math.max(0, moneyMap.monthlyRemaining))} left in cap`
                  : "Loading..."}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-100 bg-canvas p-4">
              <p className="text-xs font-medium text-muted">
                Today&apos;s Remaining
              </p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-ink sm:text-2xl">
                {moneyMap
                  ? formatRupees(Math.max(0, moneyMap.dailyRemaining))
                  : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                Daily cap:{" "}
                {moneyMap ? formatRupees(moneyMap.budget.dailyLimit) : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
              <p className="text-xs font-medium text-emerald-800">
                Savings Tracked
              </p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-emerald-700 sm:text-2xl">
                {moneyMap
                  ? `${formatRupees(moneyMap.verifiedSavingsTotal)} verified`
                  : "—"}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-sky-700">
                +{moneyMap ? formatRupees(moneyMap.estimatedSavingsTotal) : "₹0"}{" "}
                estimated
              </p>
            </div>

            <div className="rounded-2xl border border-stone-100 bg-canvas p-4">
              <p className="text-xs font-medium text-muted">
                Coordinated Instamart
              </p>
              <p className="tabular-nums mt-1 text-xl font-extrabold text-ink sm:text-2xl">
                {pantryOpp ? `${pantryOpp.groceryRequestCount} items` : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted">
                Separate from Food carts
              </p>
            </div>
          </div>
        </section>

        {/* Nearby Live Bubbles + Top MealMatch */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">
                Live Campus Bubbles Near You
              </h2>
              <Link
                href="/campus"
                className="text-xs font-semibold text-saffron-600 hover:underline"
              >
                View all →
              </Link>
            </div>

            {bubbles
              .slice(0, 3)
              .map(({ bubble, matchScore, zoneCompatibility }) => {
                const restImg =
                  restaurantImageMap.get(bubble.restaurantId) ??
                  "/images/dish-veg-biryani.svg";
                return (
                  <div
                    key={bubble.id}
                    className="group rounded-3xl border border-stone-200 bg-white p-4 shadow-card transition hover:border-saffron-300 hover:shadow-elevated sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <MediaThumb
                        src={restImg}
                        alt={bubble.restaurantName}
                        aspect="aspect-[16/10] sm:aspect-square"
                        className="w-full shrink-0 sm:w-28"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                              {bubble.status === "threshold_met"
                                ? "Threshold Met"
                                : "Matching Open"}
                            </span>
                            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                              {matchScore}% match · {zoneCompatibility}
                            </span>
                          </div>
                          <SourceBadge source={bubble.dataSource} />
                        </div>

                        <div className="mt-2.5 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-bold text-ink">
                              {bubble.title}
                            </h3>
                            <p className="text-xs font-semibold text-saffron-600">
                              {bubble.restaurantName}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                              <span>{bubble.campusZoneName}</span> ·
                              <Clock className="h-3 w-3 shrink-0" />
                              <span className="tabular-nums">
                                {getMinutesRemaining(bubble.expiresAt)}m left
                              </span>
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="tabular-nums text-lg font-extrabold text-ink">
                              {formatRupees(bubble.totalFoodValue)}
                            </p>
                            <p className="tabular-nums text-[11px] text-muted">
                              {bubble.currentMembers}/{bubble.targetMembers}{" "}
                              students
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                          <p className="text-xs font-medium text-emerald-700">
                            Est. ~₹{bubble.estimatedPerPersonFeeDrop}/person fee
                            drop
                          </p>
                          <Link
                            href={`/campus/${bubble.id}`}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                          >
                            Inspect &amp; Join <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </section>

          <section className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">
                Top ₹150 MealMatch Picks
              </h2>
              <Link
                href="/mealmatch"
                className="text-xs font-semibold text-saffron-600 hover:underline"
              >
                Customize budget →
              </Link>
            </div>

            <div className="space-y-3">
              {meals.slice(0, 3).map((m) => (
                <div
                  key={m.menuItem.id}
                  className="group flex items-center gap-3.5 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-card transition hover:border-saffron-300"
                >
                  <MediaThumb
                    src={m.menuItem.imageUrl}
                    alt={m.menuItem.itemName}
                    aspect="aspect-square"
                    className="w-20 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">
                      {m.menuItem.itemName}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {m.restaurant.name} · {m.menuItem.portionSizeLabel}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="tabular-nums text-stone-600">
                        Est.{" "}
                        <strong className="text-ink">
                          {formatRupees(m.cost.estimatedTotal)}
                        </strong>
                      </span>
                      {m.matchingBubbleId ? (
                        <Link
                          href={`/campus/${m.matchingBubbleId}`}
                          className="font-semibold text-emerald-700 hover:underline"
                        >
                          {m.matchingBubbleMembers} in bubble →
                        </Link>
                      ) : (
                        <Link
                          href="/mealmatch"
                          className="font-semibold text-saffron-600 hover:underline"
                        >
                          Start bubble →
                        </Link>
                      )}
                    </div>
                  </div>
                  <ScoreRing score={m.vfmScore} size={52} />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                href="/pantry"
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card transition hover:border-saffron-300"
              >
                <ShoppingBag className="h-4 w-4 text-saffron-500" />
                <p className="mt-2 text-sm font-bold text-ink">Smart Pantry</p>
                <p className="mt-0.5 text-xs text-muted">
                  Cook vs order &amp; Instamart
                </p>
              </Link>
              <Link
                href="/moneymap"
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card transition hover:border-saffron-300"
              >
                <PieChart className="h-4 w-4 text-saffron-500" />
                <p className="mt-2 text-sm font-bold text-ink">MoneyMap</p>
                <p className="mt-0.5 text-xs text-muted">
                  Spend &amp; savings audit
                </p>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
