"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Plus, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { useRealtimeTable } from "@/lib/hooks/useRealtimeTable";
import { formatRupees, getMinutesRemaining } from "@/lib/utils";
import type {
  BubbleMatchRecommendation,
  CampusZone,
  MealPeriod,
  Restaurant,
} from "@/types";

export default function CampusNetworkPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<
    BubbleMatchRecommendation[]
  >([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [zones, setZones] = useState<CampusZone[]>([]);
  const [selectedZone, setSelectedZone] = useState<string>("");
  const [selectedRest, setSelectedRest] = useState<string>("");

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("Dinner at 8:45 PM");
  const [createRest, setCreateRest] = useState("rest-biryani-atelier");
  const [createZone, setCreateZone] = useState("");
  const [mealPeriod, setMealPeriod] = useState<MealPeriod>("dinner");
  const [targetMembers, setTargetMembers] = useState(4);
  const [isAnonymousSignal, setIsAnonymousSignal] = useState(false);
  const [budget, setBudget] = useState(150);
  const [creating, setCreating] = useState(false);

  async function loadBubbles(
    restFilter = selectedRest,
    zoneFilter = selectedZone
  ) {
    const params = new URLSearchParams();
    if (restFilter) params.set("restaurantId", restFilter);
    if (zoneFilter) params.set("zoneId", zoneFilter);
    const res = await fetch(`/api/bubbles?${params.toString()}`, {
      cache: "no-store",
    });
    const data = await res.json();
    setRecommendations(data.recommendations ?? []);
    setRestaurants(data.restaurants ?? []);
    setZones(data.zones ?? []);
    if (!createZone && data.zones?.[0]) {
      setCreateZone(data.zones[0].id);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadBubbles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeTable("demand_bubbles", () => loadBubbles());

  async function handleCreateBubble(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    const res = await fetch("/api/bubbles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: createRest,
        campusZoneId: createZone || undefined,
        mealPeriod,
        title,
        targetMembers: Number(targetMembers),
        isAnonymousSignal,
        individualBudget: Number(budget),
      }),
    });
    setCreating(false);
    if (res.ok) {
      setShowCreate(false);
      showToast("Demand bubble published to your campus zone!");
      await loadBubbles();
    }
  }

  const restaurantImgMap = new Map(
    restaurants.map((r) => [r.id, r.imageUrl])
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-saffron-600">
              CampusBite Network
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">
              Find Your Food Mates
            </h1>
            <p className="text-sm text-muted">
              College-verified ordering bubbles. Same campus, compatible zone
              &amp; time window, separate individual checkouts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-saffron-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-saffron-600"
          >
            <Plus className="h-4 w-4" />
            {showCreate ? "Close Form" : "Start Demand Bubble"}
          </button>
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-3xl border border-stone-200 bg-white p-4 shadow-card md:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-stone-600">
              Filter by Restaurant
            </label>
            <select
              value={selectedRest}
              onChange={(e) => {
                setSelectedRest(e.target.value);
                loadBubbles(e.target.value, selectedZone);
              }}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All campus restaurants</option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-600">
              Your Delivery Zone
            </label>
            <select
              value={selectedZone}
              onChange={(e) => {
                setSelectedZone(e.target.value);
                loadBubbles(selectedRest, e.target.value);
              }}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Default profile zone</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <div className="flex min-h-[42px] w-full items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              Only verified NIT Campus students can view or join these bubbles.
            </div>
          </div>
        </div>

        {/* Create bubble form */}
        {showCreate && (
          <form
            onSubmit={handleCreateBubble}
            className="rounded-3xl border border-saffron-200 bg-white p-5 shadow-elevated sm:p-6 animate-fade-in"
          >
            <h2 className="text-base font-bold text-ink">
              Launch New Campus Demand Bubble
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="text-xs font-semibold text-stone-700">
                  Bubble Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700">
                  Restaurant
                </label>
                <select
                  value={createRest}
                  onChange={(e) => setCreateRest(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                >
                  {restaurants.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700">
                  Hostel / Pickup Zone
                </label>
                <select
                  value={createZone}
                  onChange={(e) => setCreateZone(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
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
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="snacks">Snacks</option>
                  <option value="dinner">Dinner</option>
                  <option value="late_night">Late Night</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700">
                  Target Students
                </label>
                <input
                  type="number"
                  min={2}
                  max={10}
                  value={targetMembers}
                  onChange={(e) => setTargetMembers(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-700">
                  Your Budget (₹)
                </label>
                <input
                  type="number"
                  min={50}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700">
                <input
                  type="checkbox"
                  checked={isAnonymousSignal}
                  onChange={(e) => setIsAnonymousSignal(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300"
                />
                Post as an anonymous demand signal first (interest without
                immediate commitment)
              </label>
              <button
                type="submit"
                disabled={creating}
                className="min-h-[42px] rounded-xl bg-stone-900 px-5 py-2 text-sm font-semibold text-white hover:bg-stone-800"
              >
                {creating ? "Publishing..." : "Publish Bubble"}
              </button>
            </div>
          </form>
        )}

        {/* Bubbles grid */}
        {loading ? (
          <CardGridSkeleton count={4} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {recommendations.map(({ bubble, matchScore, reasons }) => {
              const fillPct = Math.min(
                100,
                Math.round(
                  (bubble.currentMembers / Math.max(1, bubble.targetMembers)) *
                    100
                )
              );
              const imgUrl =
                restaurantImgMap.get(bubble.restaurantId) ??
                "/images/dish-veg-biryani.svg";

              return (
                <div
                  key={bubble.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card transition hover:border-saffron-300 hover:shadow-elevated"
                >
                  <div>
                    <div className="relative aspect-[16/8] bg-stone-100">
                      <MediaThumb
                        src={imgUrl}
                        alt={bubble.restaurantName}
                        aspect="aspect-[16/8]"
                        className="rounded-none border-0"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
                      <div className="absolute left-4 right-4 top-3 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                          {bubble.status === "threshold_met"
                            ? "Threshold Reached"
                            : "Open Bubble"}
                        </span>
                        <SourceBadge source={bubble.dataSource} />
                      </div>
                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg font-bold">
                            {bubble.title}
                          </h3>
                          <p className="truncate text-xs font-medium text-white/90">
                            {bubble.restaurantName} · {bubble.campusZoneName}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm tabular-nums">
                          <Clock className="h-3 w-3" />
                          {getMinutesRemaining(bubble.expiresAt)}m left
                        </span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-canvas p-3 text-center">
                        <div>
                          <p className="text-[11px] text-muted">Students</p>
                          <p className="tabular-nums text-base font-extrabold text-ink">
                            {bubble.currentMembers}/{bubble.targetMembers}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted">Group Value</p>
                          <p className="tabular-nums text-base font-extrabold text-ink">
                            {formatRupees(bubble.totalFoodValue)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted">Match</p>
                          <p className="tabular-nums text-base font-extrabold text-emerald-700">
                            {matchScore}%
                          </p>
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                          <div
                            className="h-full rounded-full bg-saffron-500 transition-all"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>

                      <ul className="mt-3 space-y-1">
                        {reasons.slice(0, 3).map((r) => (
                          <li
                            key={r}
                            className="flex items-center gap-1.5 text-xs text-stone-600"
                          >
                            <Users className="h-3 w-3 shrink-0 text-saffron-500" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-stone-100 px-5 py-3.5">
                    <span className="text-xs text-muted">
                      Min threshold: {bubble.minThreshold} students
                    </span>
                    <Link
                      href={`/campus/${bubble.id}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                    >
                      Open Bubble <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
