"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ChefHat,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MediaThumb } from "@/components/ui/MediaThumb";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { useRealtimeTable } from "@/lib/hooks/useRealtimeTable";
import { formatRupees, getMinutesRemaining } from "@/lib/utils";
import type {
  CoordinatedDemandOpportunity,
  GroceryRequestItem,
  InstamartProduct,
  Pantry,
  PantryItem,
} from "@/types";

export default function SmartPantryPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [pantry, setPantry] = useState<Pantry | null>(null);
  const [lowStock, setLowStock] = useState<PantryItem[]>([]);
  const [groceryRequests, setGroceryRequests] = useState<GroceryRequestItem[]>(
    []
  );
  const [instamart, setInstamart] = useState<InstamartProduct[]>([]);
  const [opportunity, setOpportunity] =
    useState<CoordinatedDemandOpportunity | null>(null);
  const [search, setSearch] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState(1);

  async function loadPantry(q = search) {
    const [pantryRes, coordRes] = await Promise.all([
      fetch(`/api/pantry?q=${encodeURIComponent(q)}`, { cache: "no-store" }),
      fetch("/api/pantry/coordinate", { cache: "no-store" }),
    ]);
    const pData = await pantryRes.json();
    const cData = await coordRes.json();
    setPantry(pData.pantry);
    setLowStock(pData.lowStockItems ?? []);
    setGroceryRequests(pData.groceryRequests ?? []);
    setInstamart(pData.instamartCatalog?.data ?? []);
    setOpportunity(cData.opportunity ?? null);
    setLoading(false);
  }

  useEffect(() => {
    loadPantry();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useRealtimeTable("pantry_items", () => loadPantry());
  useRealtimeTable("grocery_lists", () => loadPantry());

  async function adjustQty(pantryItemId: string, delta: number) {
    await fetch("/api/pantry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "adjust_quantity", pantryItemId, delta }),
    });
    await loadPantry();
  }

  async function addGroceryFromCatalog(prod: InstamartProduct) {
    await fetch("/api/pantry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_grocery_request",
        itemName: prod.name,
        quantity: 1,
        estimatedPrice: prod.price,
        swiggyProductId: prod.id,
      }),
    });
    showToast(`Added ${prod.name} to coordinated Instamart window`);
    await loadPantry();
  }

  async function addCustomPantryItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newItemName.trim()) return;
    await fetch("/api/pantry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_pantry_item",
        itemName: newItemName,
        quantity: Number(newItemQty),
      }),
    });
    showToast(`Added ${newItemName} to shared pantry`);
    setNewItemName("");
    await loadPantry();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-saffron-600">
            Smart Hostel Pantry · Instamart Coordination
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Shared Pantry &amp; Separate Food/Grocery Demand
          </h1>
          <p className="text-sm text-muted">
            Coordinate hostel grocery timing alongside nearby food bubbles
            while keeping Swiggy Food and Instamart carts strictly independent.
          </p>
        </div>

        {loading ? (
          <CardGridSkeleton count={2} />
        ) : (
          <>
            {/* Coordinated Food + Instamart Demand Panel */}
            {opportunity && (
              <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-ink">
                      Coordinated Campus Window — {opportunity.zoneName}
                    </h2>
                    <p className="tabular-nums text-xs text-muted">
                      Window closes in{" "}
                      {getMinutesRemaining(opportunity.windowEndsAt)} min ·{" "}
                      {opportunity.foodBubbleCount} food bubbles &amp;{" "}
                      {opportunity.groceryRequestCount} Instamart requests
                    </p>
                  </div>
                  <SourceBadge source={opportunity.dataSource} />
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-saffron-200 bg-saffron-50/50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-saffron-700">
                      1. Swiggy Food Cart Estimate (Separate)
                    </p>
                    <p className="tabular-nums mt-2 text-2xl font-extrabold text-ink">
                      {formatRupees(opportunity.foodCartEstimate.subtotal)}
                    </p>
                    <p className="mt-1 text-xs text-stone-600">
                      Restaurants:{" "}
                      {opportunity.foodCartEstimate.restaurantNames.join(
                        ", "
                      ) || "None"}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-stone-700">
                      {opportunity.foodCartEstimate.checkoutOwner}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      2. Swiggy Instamart Cart Estimate (Separate)
                    </p>
                    <p className="tabular-nums mt-2 text-2xl font-extrabold text-ink">
                      {formatRupees(opportunity.instamartCartEstimate.subtotal)}
                    </p>
                    <p className="tabular-nums mt-1 text-xs text-stone-600">
                      {opportunity.instamartCartEstimate.itemCount} grocery
                      items queued · Est. fees{" "}
                      {formatRupees(
                        opportunity.instamartCartEstimate
                          .estimatedDeliveryAndFees
                      )}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-emerald-800">
                      {opportunity.instamartCartEstimate.checkoutOwner}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-muted">
                  {opportunity.coordinationNote}
                </p>
              </section>
            )}

            {/* Cook vs Order AI Pantry Suggestions */}
            {opportunity && opportunity.cookVsOrderSuggestions.length > 0 && (
              <section className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card">
                <div className="grid md:grid-cols-12">
                  <div className="relative min-h-[160px] md:col-span-4">
                    <MediaThumb
                      src="/images/pantry-hostel-cook.svg"
                      alt="Hostel kitchenette cooking egg toast and ramen"
                      aspect="aspect-[16/9] md:h-full md:aspect-auto"
                      className="h-full w-full rounded-none border-0"
                    />
                  </div>
                  <div className="p-5 md:col-span-8">
                    <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                      <ChefHat className="h-4 w-4 text-saffron-500" />
                      Cook With Existing Pantry vs. Ordering
                    </h2>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {opportunity.cookVsOrderSuggestions.map((s) => (
                        <div
                          key={s.title}
                          className="rounded-2xl border border-stone-200 bg-canvas p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-ink">
                              {s.title}
                            </p>
                            <span className="tabular-nums shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                              Save ~{formatRupees(s.savings)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            Uses: {s.pantryItemsUsed.join(", ")}
                          </p>
                          <p className="tabular-nums mt-2 text-xs text-stone-700">
                            Hostel cook cost:{" "}
                            <strong>{formatRupees(s.estimatedCookCost)}</strong>{" "}
                            vs comparable order{" "}
                            {formatRupees(s.comparableOrderCost)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Shared Pantry Inventory */}
              <section className="space-y-3 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-ink">
                    {pantry?.name ?? "Hostel Pantry"}
                  </h2>
                  {lowStock.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                      {lowStock.length} running low
                    </span>
                  )}
                </div>

                <form onSubmit={addCustomPantryItem} className="flex gap-2">
                  <input
                    type="text"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="Add pantry item (e.g., Peanut Butter)"
                    className="min-h-[42px] flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newItemQty}
                    onChange={(e) => setNewItemQty(Number(e.target.value))}
                    className="min-h-[42px] w-20 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm tabular-nums"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
                  >
                    Add
                  </button>
                </form>

                <div className="space-y-2.5">
                  {pantry?.items.map((item) => {
                    const isLow = item.quantity <= item.lowStockThreshold;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 shadow-card ${
                          isLow
                            ? "border-amber-200 bg-amber-50/40"
                            : "border-stone-200 bg-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">
                            {item.itemName}
                          </p>
                          <p className="text-xs text-muted">
                            {item.category} · Shared by {item.sharedWithCount}{" "}
                            roommates {isLow ? "· Running low" : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Decrease ${item.itemName}`}
                            onClick={() => adjustQty(item.id, -0.5)}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white hover:bg-stone-50"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="tabular-nums w-16 text-center text-xs font-bold">
                            {item.quantity} {item.unit}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase ${item.itemName}`}
                            onClick={() => adjustQty(item.id, 0.5)}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white hover:bg-stone-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Instamart Discovery + Shared Grocery List */}
              <section className="space-y-4 lg:col-span-6">
                <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-ink">
                      Shared Instamart Requests ({groceryRequests.length})
                    </h2>
                    <SourceBadge source="simulated_prototype" />
                  </div>
                  <div className="mt-3 space-y-2">
                    {groceryRequests.map((g) => (
                      <div
                        key={g.id}
                        className="flex items-center justify-between rounded-xl bg-canvas px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            {g.quantity}× {g.itemName}
                          </p>
                          <p className="text-muted">
                            Requested by {g.requesterName} · {g.campusZoneName}
                          </p>
                        </div>
                        <span className="tabular-nums font-bold text-ink">
                          {formatRupees(g.estimatedPrice * g.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-1.5 text-base font-bold text-ink">
                      <ShoppingBag className="h-4 w-4 text-saffron-500" />
                      Instamart Catalog Discovery
                    </h2>
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                      <Sparkles className="h-3 w-3" /> MCP Adapter
                    </span>
                  </div>

                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      loadPantry(e.target.value);
                    }}
                    placeholder="Search milk, eggs, bread, oats..."
                    className="mt-3 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                  />

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {instamart.map((prod) => (
                      <div
                        key={prod.id}
                        className="group flex flex-col justify-between rounded-2xl border border-stone-200 p-3 transition hover:border-saffron-300"
                      >
                        <div className="flex items-center gap-3">
                          <MediaThumb
                            src={prod.imageUrl}
                            alt={prod.name}
                            aspect="aspect-square"
                            className="w-16 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-muted">
                              {prod.unitLabel} · {prod.category}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5">
                          <span className="tabular-nums text-sm font-extrabold text-ink">
                            {formatRupees(prod.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => addGroceryFromCatalog(prod)}
                            className="min-h-[34px] rounded-lg bg-saffron-500 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-saffron-600"
                          >
                            + Add to Window
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
