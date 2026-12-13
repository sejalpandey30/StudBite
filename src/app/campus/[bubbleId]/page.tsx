"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldAlert,
  UserPlus,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { useRealtimeTable } from "@/lib/hooks/useRealtimeTable";
import { formatRupees, getMinutesRemaining } from "@/lib/utils";
import type { DemandBubble, MenuItem, Restaurant } from "@/types";

export default function BubbleDetailPage() {
  const params = useParams<{ bubbleId: string }>();
  const bubbleId = params.bubbleId;
  const { showToast } = useToast();

  const [bubble, setBubble] = useState<DemandBubble | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [budget, setBudget] = useState<number>(150);
  const [busy, setBusy] = useState(false);
  const [loggedOrder, setLoggedOrder] = useState(false);

  async function loadBubble() {
    const res = await fetch(`/api/bubbles/${bubbleId}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setBubble(data.bubble);
    setRestaurant(data.restaurant);
    setMenuItems(data.menuItems ?? []);
    if (!selectedItemId && data.menuItems?.[0]) {
      setSelectedItemId(data.menuItems[0].id);
    }
  }

  useEffect(() => {
    loadBubble();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bubbleId]);

  useRealtimeTable("bubble_members", () => loadBubble());
  useRealtimeTable("demand_bubbles", () => loadBubble());

  async function handleJoinOrUpdate(action: "join" | "leave") {
    setBusy(true);
    const res = await fetch(`/api/bubbles/${bubbleId}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        individualBudget: Number(budget),
        menuItemId: selectedItemId || undefined,
        quantity: 1,
        status: "committed",
      }),
    });
    setBusy(false);
    if (res.ok) {
      showToast(
        action === "leave"
          ? "You left the demand bubble."
          : "Your item selection is locked in the bubble!"
      );
      await loadBubble();
    }
  }

  async function handleRecordToMoneyMap() {
    if (!bubble) return;
    const item =
      menuItems.find((m) => m.id === selectedItemId) ?? menuItems[0];
    const foodCost = item?.basePrice ?? 120;
    const estimatedTotal = foodCost + 24;

    setBusy(true);
    const res = await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderType: "food",
        orderMode: "group",
        restaurantOrStore: bubble.restaurantName,
        category: "Dinner",
        amount: estimatedTotal,
        feeAmount: 24,
        bubbleId: bubble.id,
        notes: `Independent checkout via ${bubble.title}`,
        estimatedSaving: bubble.estimatedPerPersonFeeDrop,
      }),
    });
    setBusy(false);
    if (res.ok) {
      setLoggedOrder(true);
      showToast("Order logged to MoneyMap with estimated pool savings!");
    }
  }

  if (!bubble) {
    return (
      <AppShell>
        <CardGridSkeleton count={2} />
      </AppShell>
    );
  }

  const alreadyJoined = bubble.members.some((m) =>
    m.displayAlias.includes("(You)")
  );

  return (
    <AppShell>
      <div className="space-y-6 animate-fade-in">
        <Link
          href="/campus"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Campus Network
        </Link>

        {/* Bubble Hero */}
        <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card">
          <div className="grid md:grid-cols-12">
            <div className="relative min-h-[180px] md:col-span-4">
              <MediaThumb
                src={restaurant?.imageUrl ?? "/images/dish-veg-biryani.svg"}
                alt={bubble.restaurantName}
                aspect="aspect-[16/10] md:h-full md:aspect-auto"
                className="h-full w-full rounded-none border-0"
              />
            </div>
            <div className="p-5 sm:p-6 md:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    {bubble.status === "threshold_met"
                      ? "Group Threshold Met"
                      : "Matching Open"}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-700">
                    <Clock className="h-3.5 w-3.5" />
                    {getMinutesRemaining(bubble.expiresAt)} min left
                  </span>
                </div>
                <SourceBadge source={bubble.dataSource} />
              </div>

              <h1 className="mt-3 text-2xl font-extrabold text-ink">
                {bubble.title}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {bubble.restaurantName} · {bubble.campusZoneName}{" "}
                {restaurant ? `· ${restaurant.etaMinutes} min ETA` : ""}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-canvas p-3.5">
                  <p className="text-[11px] text-muted">Students</p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-ink sm:text-2xl">
                    {bubble.currentMembers} / {bubble.targetMembers}
                  </p>
                </div>
                <div className="rounded-2xl bg-canvas p-3.5">
                  <p className="text-[11px] text-muted">Group Value</p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-ink sm:text-2xl">
                    {formatRupees(bubble.totalFoodValue)}
                  </p>
                </div>
                <div className="rounded-2xl bg-emerald-50/70 p-3.5">
                  <p className="text-[11px] text-emerald-800">Est. Fee Drop</p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-emerald-700 sm:text-2xl">
                    ~{formatRupees(bubble.estimatedPerPersonFeeDrop)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Individual Checkout Protection:</strong> Each student
                  keeps their own dish selection and pays independently.
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Participants & their individual items */}
          <section className="space-y-3 lg:col-span-7">
            <h2 className="text-lg font-bold text-ink">
              Participating Students ({bubble.members.length})
            </h2>
            {bubble.members.map((member) => {
              const initials = member.displayAlias
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0])
                .join("")
                .toUpperCase();
              return (
                <div
                  key={member.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-card"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-saffron-100 text-xs font-bold text-saffron-700">
                        {initials}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-ink">
                          {member.displayAlias}
                        </p>
                        <p className="tabular-nums text-xs text-muted">
                          {member.zoneName} · Budget{" "}
                          {formatRupees(member.individualBudget)}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-stone-700">
                      {member.status.replace("_", " ")}
                    </span>
                  </div>
                  {member.selectedItems.length > 0 && (
                    <div className="mt-3 space-y-1 border-t border-stone-100 pt-2.5">
                      {member.selectedItems.map((it, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between text-xs text-stone-700"
                        >
                          <span>
                            {it.quantity}× {it.itemName}
                          </span>
                          <span className="tabular-nums font-semibold">
                            {formatRupees(it.unitPrice * it.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* Join / Select Your Own Item */}
          <section className="lg:col-span-5">
            <div className="sticky top-20 rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
              <h2 className="text-base font-bold text-ink">
                {alreadyJoined
                  ? "Update Your Selection"
                  : "Join Bubble with Your Own Item"}
              </h2>

              <div className="mt-4 space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-stone-700">
                    Your Menu Item ({bubble.restaurantName})
                  </label>
                  <select
                    value={selectedItemId}
                    onChange={(e) => setSelectedItemId(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  >
                    {menuItems.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.itemName} — {formatRupees(m.basePrice)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-700">
                    Your Individual Budget (₹)
                  </label>
                  <input
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-semibold tabular-nums"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleJoinOrUpdate("join")}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-saffron-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-saffron-600"
                  >
                    <UserPlus className="h-4 w-4" />
                    {alreadyJoined ? "Update My Item" : "Join This Bubble"}
                  </button>
                  {alreadyJoined && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJoinOrUpdate("leave")}
                      className="min-h-[44px] rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      Leave
                    </button>
                  )}
                </div>

                {alreadyJoined && (
                  <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-bold text-emerald-800">
                      Ready to complete your independent order?
                    </p>
                    <p className="mt-1 text-xs text-emerald-700">
                      Record your StudBite order into MoneyMap to update monthly
                      spend &amp; estimated pool savings.
                    </p>
                    {loggedOrder ? (
                      <Link
                        href="/moneymap"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 underline"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Recorded! View in
                        MoneyMap →
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleRecordToMoneyMap}
                        className="mt-3 min-h-[42px] w-full rounded-xl bg-emerald-700 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Confirm Independent Order &amp; Log to MoneyMap
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
