import type {
  BudgetConfig,
  MoneyMapSummary,
  SavingsRecord,
  TransactionRecord,
} from "@/types";

export function computeMoneyMapSummary(params: {
  transactions: TransactionRecord[];
  budget: BudgetConfig;
  savingsLedger: SavingsRecord[];
  now?: Date;
}): MoneyMapSummary {
  const { transactions, budget, savingsLedger, now = new Date() } = params;

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 7);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let dailySpent = 0;
  let weeklySpent = 0;
  let monthlySpent = 0;
  let foodSpent = 0;
  let grocerySpent = 0;
  let individualSpent = 0;
  let groupSpent = 0;

  const restaurantMap = new Map<string, { amount: number; count: number }>();
  const categoryMap = new Map<string, number>();

  for (const tx of transactions) {
    const dt = new Date(tx.occurredAt);
    if (dt >= startOfDay) dailySpent += tx.amount;
    if (dt >= startOfWeek) weeklySpent += tx.amount;
    if (dt >= startOfMonth) {
      monthlySpent += tx.amount;
      if (tx.orderType === "food") foodSpent += tx.amount;
      else grocerySpent += tx.amount;

      if (tx.orderMode === "individual") individualSpent += tx.amount;
      else groupSpent += tx.amount;

      const restEntry = restaurantMap.get(tx.restaurantOrStore) ?? {
        amount: 0,
        count: 0,
      };
      restEntry.amount += tx.amount;
      restEntry.count += 1;
      restaurantMap.set(tx.restaurantOrStore, restEntry);

      categoryMap.set(
        tx.category,
        (categoryMap.get(tx.category) ?? 0) + tx.amount
      );
    }
  }

  const totalOrderSpend = individualSpent + groupSpent;
  const individualSharePct =
    totalOrderSpend > 0
      ? Math.round((individualSpent / totalOrderSpend) * 100)
      : 0;

  const byRestaurant = Array.from(restaurantMap.entries())
    .map(([name, val]) => ({ name, amount: val.amount, count: val.count }))
    .sort((a, b) => b.amount - a.amount);

  const byCategory = Array.from(categoryMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const verifiedSavingsTotal = savingsLedger
    .filter((s) => s.savingsType === "verified")
    .reduce((sum, s) => sum + s.amount, 0);

  const estimatedSavingsTotal = savingsLedger
    .filter((s) => s.savingsType === "estimated")
    .reduce((sum, s) => sum + s.amount, 0);

  const alerts: MoneyMapSummary["alerts"] = [];
  const monthlyPct =
    budget.monthlyLimit > 0 ? (monthlySpent / budget.monthlyLimit) * 100 : 0;
  const weeklyPct =
    budget.weeklyLimit > 0 ? (weeklySpent / budget.weeklyLimit) * 100 : 0;

  if (monthlyPct >= 100) {
    alerts.push({
      level: "critical",
      message: `Monthly food spend (₹${monthlySpent}) exceeded your ₹${budget.monthlyLimit} budget.`,
    });
  } else if (monthlyPct >= budget.alertThresholdPct) {
    alerts.push({
      level: "warning",
      message: `You have used ${Math.round(monthlyPct)}% of your ₹${budget.monthlyLimit} monthly budget.`,
    });
  }

  if (weeklyPct >= 100) {
    alerts.push({
      level: "warning",
      message: `Weekly spend (₹${weeklySpent}) crossed your ₹${budget.weeklyLimit} target.`,
    });
  }

  const aiInsight =
    individualSharePct >= 50
      ? `You spent ${individualSharePct}% of your monthly food budget on individual orders. Exploring CampusBite demand bubbles at peak dinner hours could reduce per-order delivery overhead where group offers apply.`
      : `Great balance: ${100 - individualSharePct}% of your spend was coordinated via CampusBite groups, keeping you ₹${Math.max(0, budget.monthlyLimit - monthlySpent)} under your monthly cap.`;

  const recentTransactions = [...transactions].sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
  );

  return {
    dailySpent,
    weeklySpent,
    monthlySpent,
    budget,
    monthlyRemaining: budget.monthlyLimit - monthlySpent,
    dailyRemaining: budget.dailyLimit - dailySpent,
    weeklyRemaining: budget.weeklyLimit - weeklySpent,
    foodVsGrocery: {
      food: foodSpent,
      grocery: grocerySpent,
    },
    individualVsGroup: {
      individual: individualSpent,
      group: groupSpent,
      individualSharePct,
    },
    byRestaurant,
    byCategory,
    verifiedSavingsTotal,
    estimatedSavingsTotal,
    alerts,
    aiInsight,
    recentTransactions,
    savingsLedger,
  };
}
