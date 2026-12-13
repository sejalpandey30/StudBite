"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, Plus, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { formatRupees } from "@/lib/utils";
import type { MoneyMapSummary, OrderMode, OrderType } from "@/types";

const CHART_COLORS = ["#EA580C", "#059669", "#0284C7", "#D97706", "#78716C"];

export default function MoneyMapPage() {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<
    (MoneyMapSummary & { aiPowered?: boolean }) | null
  >(null);

  const [restaurantOrStore, setRestaurantOrStore] = useState("");
  const [amount, setAmount] = useState(145);
  const [orderType, setOrderType] = useState<OrderType>("food");
  const [orderMode, setOrderMode] = useState<OrderMode>("group");
  const [category, setCategory] = useState("Dinner");
  const [saving, setSaving] = useState(false);

  async function loadMoneyMap() {
    const res = await fetch("/api/moneymap", { cache: "no-store" });
    const data = await res.json();
    setSummary(data);
  }

  useEffect(() => {
    loadMoneyMap();
  }, []);

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!restaurantOrStore.trim()) return;
    setSaving(true);
    await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderType,
        orderMode,
        restaurantOrStore,
        category,
        amount: Number(amount),
        estimatedSaving: orderMode === "group" ? 18 : 0,
      }),
    });
    showToast(`Logged ₹${amount} at ${restaurantOrStore}`);
    setRestaurantOrStore("");
    setSaving(false);
    await loadMoneyMap();
  }

  if (!summary) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  const splitChart = [
    { name: "Food Orders", value: summary.foodVsGrocery.food },
    { name: "Groceries", value: summary.foodVsGrocery.grocery },
  ];

  const barData = summary.byRestaurant.map((r) => ({
    ...r,
    shortName: r.name.length > 14 ? `${r.name.slice(0, 12)}…` : r.name,
  }));

  const monthlyPct = Math.min(
    100,
    Math.round(
      (summary.monthlySpent / Math.max(1, summary.budget.monthlyLimit)) * 100
    )
  );

  return (
    <AppShell>
      <div className="space-y-6 animate-fade-in">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-saffron-600">
            MoneyMap · Student Spend Intelligence
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Where Is My Food Money Going?
          </h1>
          <p className="text-sm text-muted">
            Tracks manual entries and StudBite orders, keeping verified savings
            strictly separate from estimated pool savings.
          </p>
        </div>

        {/* Alerts */}
        {summary.alerts.length > 0 && (
          <div className="space-y-2">
            {summary.alerts.map((a, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                {a.message}
              </div>
            ))}
          </div>
        )}

        {/* Progressive KPI Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
            <p className="text-xs font-medium text-muted">
              Monthly Food &amp; Grocery
            </p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-ink">
              {formatRupees(summary.monthlySpent)}
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full bg-saffron-500"
                style={{ width: `${monthlyPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs font-semibold text-emerald-700">
              {summary.monthlyRemaining >= 0
                ? `${formatRupees(summary.monthlyRemaining)} below ${formatRupees(summary.budget.monthlyLimit)} cap`
                : `${formatRupees(Math.abs(summary.monthlyRemaining))} over cap`}
            </p>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
            <p className="text-xs font-medium text-muted">
              Individual vs. Group
            </p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-ink">
              {summary.individualVsGroup.individualSharePct}%
            </p>
            <p className="tabular-nums mt-2 text-xs text-muted">
              Solo {formatRupees(summary.individualVsGroup.individual)} · Group{" "}
              {formatRupees(summary.individualVsGroup.group)}
            </p>
          </div>

          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-card">
            <p className="text-xs font-semibold text-emerald-800">
              Verified Savings
            </p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-emerald-700">
              {formatRupees(summary.verifiedSavingsTotal)}
            </p>
            <p className="mt-2 text-xs text-emerald-700">
              Confirmed fees/discounts only
            </p>
          </div>

          <div className="rounded-3xl border border-sky-200 bg-sky-50/50 p-5 shadow-card">
            <p className="text-xs font-semibold text-sky-800">
              Estimated Savings
            </p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-sky-700">
              {formatRupees(summary.estimatedSavingsTotal)}
            </p>
            <p className="mt-2 text-xs text-sky-700">
              Projected pool / cook-vs-order
            </p>
          </div>
        </div>

        {/* AI Weekly Insight */}
        <section className="rounded-3xl border border-saffron-200 bg-saffron-50/70 p-5 shadow-card">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-saffron-700">
            <Sparkles className="h-4 w-4" />
            {summary.aiPowered
              ? "Gemini Weekly Spending Insight"
              : "Your Weekly Spending Insight"}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            {summary.aiInsight}
          </p>
        </section>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card lg:col-span-7">
            <h2 className="text-base font-bold text-ink">
              Spending by Restaurant / Store
            </h2>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 11 }}
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="amount" fill="#EA580C" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card lg:col-span-5">
            <h2 className="text-base font-bold text-ink">
              Food vs. Groceries Split
            </h2>
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={splitChart}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {splitChart.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="tabular-nums flex justify-center gap-6 text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-saffron-500" />
                Food: {formatRupees(summary.foodVsGrocery.food)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                Groceries: {formatRupees(summary.foodVsGrocery.grocery)}
              </span>
            </div>
          </div>
        </div>

        {/* Log Expense + Ledger */}
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddExpense}
            className="space-y-3 rounded-3xl border border-stone-200 bg-white p-5 shadow-card lg:col-span-5"
          >
            <h2 className="flex items-center gap-1.5 text-base font-bold text-ink">
              <Plus className="h-4 w-4 text-saffron-500" />
              Log Manual Expense
            </h2>
            <p className="text-xs text-muted">
              Only manual entries and CampusBite-recorded orders are tracked —
              never fabricated external bank or Swiggy history.
            </p>
            <input
              type="text"
              required
              value={restaurantOrStore}
              onChange={(e) => setRestaurantOrStore(e.target.value)}
              placeholder="Restaurant or store name"
              className="min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                placeholder="Amount (₹)"
                className="min-h-[42px] rounded-xl border border-stone-200 px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="min-h-[42px] rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={orderType}
                onChange={(e) => setOrderType(e.target.value as OrderType)}
                className="min-h-[42px] rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                <option value="food">Food Order</option>
                <option value="grocery">Grocery</option>
              </select>
              <select
                value={orderMode}
                onChange={(e) => setOrderMode(e.target.value as OrderMode)}
                className="min-h-[42px] rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                <option value="group">Group Bubble</option>
                <option value="individual">Individual</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] w-full rounded-xl bg-stone-900 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
            >
              {saving ? "Recording..." : "Add to MoneyMap"}
            </button>
          </form>

          <div className="space-y-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-card lg:col-span-7">
            <h2 className="text-base font-bold text-ink">
              Recent Transactions &amp; Savings Ledger
            </h2>
            <div className="space-y-2">
              {summary.recentTransactions.slice(0, 6).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-ink">
                      {tx.restaurantOrStore}
                    </p>
                    <p className="truncate text-muted">
                      {tx.category} · {tx.orderType} · {tx.orderMode} · source:{" "}
                      {tx.dataSource}
                    </p>
                  </div>
                  <span className="tabular-nums shrink-0 text-sm font-extrabold text-ink">
                    {formatRupees(tx.amount)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-stone-100 pt-3">
              <p className="mb-2 text-xs font-semibold text-stone-600">
                Savings Audit Trail
              </p>
              <div className="space-y-2">
                {summary.savingsLedger.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 px-3 py-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <SourceBadge source={s.savingsType} />
                      <span className="text-stone-700">{s.reason}</span>
                    </div>
                    <span className="tabular-nums font-bold text-ink">
                      {formatRupees(s.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
