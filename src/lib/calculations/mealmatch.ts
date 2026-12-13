import type {
  CostBreakdown,
  DemandBubble,
  DietaryPreference,
  HungerLevel,
  MealMatchResult,
  MealPeriod,
  MenuItem,
  Restaurant,
} from "@/types";

export interface MealMatchQuery {
  budget: number;
  mealPeriod: MealPeriod;
  dietaryPreference: DietaryPreference | "any";
  hungerLevel: HungerLevel;
  tasteTags: string[];
}

export function isDietaryCompatible(
  itemDiet: DietaryPreference,
  preferred: DietaryPreference | "any"
): boolean {
  if (preferred === "any" || preferred === "non_veg") return true;
  if (preferred === "veg") {
    return itemDiet === "veg" || itemDiet === "vegan" || itemDiet === "jain";
  }
  if (preferred === "egg") {
    return (
      itemDiet === "egg" ||
      itemDiet === "veg" ||
      itemDiet === "vegan" ||
      itemDiet === "jain"
    );
  }
  return itemDiet === preferred;
}

export function calculateCostBreakdown(
  menuItem: MenuItem,
  restaurant: Restaurant,
  activeBubbleMembersCount?: number
): CostBreakdown {
  const foodCost = menuItem.basePrice;
  const deliveryFee = restaurant.avgDeliveryFee;
  const platformFee = restaurant.platformFee;
  const packagingFee = restaurant.packagingFee;
  const discount = menuItem.eligibleDiscount;
  const taxableBase = Math.max(0, foodCost - discount);
  const taxes = Math.round(taxableBase * 0.05);

  const estimatedTotal = Math.max(
    0,
    foodCost + deliveryFee + platformFee + packagingFee + taxes - discount
  );

  if (
    activeBubbleMembersCount &&
    activeBubbleMembersCount >= 2 &&
    restaurant.supportsGroupPooling
  ) {
    const pooledDelivery = Math.round(deliveryFee / activeBubbleMembersCount);
    const pooledEstimatedTotal = Math.max(
      0,
      foodCost + pooledDelivery + platformFee + packagingFee + taxes - discount
    );
    return {
      foodCost,
      deliveryFee,
      platformFee,
      packagingFee,
      taxes,
      discount,
      estimatedTotal,
      pooledEstimatedTotal,
      potentialPerPersonSaving: Math.max(0, estimatedTotal - pooledEstimatedTotal),
    };
  }

  return {
    foodCost,
    deliveryFee,
    platformFee,
    packagingFee,
    taxes,
    discount,
    estimatedTotal,
  };
}

export function calculateValueForMoneyScore(params: {
  estimatedTotal: number;
  budget: number;
  portionScore: number;
  hungerLevel: HungerLevel;
  itemTags: string[];
  tasteTags: string[];
  rating: number;
  dietaryCompatible: boolean;
}): {
  vfmScore: number;
  scoreBreakdown: MealMatchResult["scoreBreakdown"];
} {
  const {
    estimatedTotal,
    budget,
    portionScore,
    hungerLevel,
    itemTags,
    tasteTags,
    rating,
    dietaryCompatible,
  } = params;

  const safeBudget = Math.max(1, budget);
  let affordability: number;
  if (estimatedTotal <= safeBudget) {
    const marginRatio = (safeBudget - estimatedTotal) / safeBudget;
    affordability = Math.round(Math.min(100, 68 + marginRatio * 64));
  } else {
    const overRatio = (estimatedTotal - safeBudget) / safeBudget;
    affordability = Math.round(Math.max(0, 48 - overRatio * 120));
  }

  let portion = portionScore;
  if (hungerLevel === "high") {
    portion = portionScore >= 80 ? Math.min(100, portionScore + 6) : Math.max(30, portionScore - 10);
  } else if (hungerLevel === "low") {
    portion = portionScore <= 78 ? Math.min(100, portionScore + 10) : Math.max(55, portionScore - 5);
  }

  const normalizedTaste = tasteTags.map((t) => t.toLowerCase());
  const matches = itemTags.filter((t) =>
    normalizedTaste.includes(t.toLowerCase())
  ).length;
  const taste = Math.min(100, 55 + matches * 22);

  const ratingScore = Math.round(Math.min(100, (rating / 5) * 100));
  const dietary = dietaryCompatible ? 100 : 0;

  // Prototype weights: S = 0.30A + 0.25P + 0.20T + 0.15R + 0.10D
  const vfmScore = Math.round(
    0.3 * affordability +
      0.25 * portion +
      0.2 * taste +
      0.15 * ratingScore +
      0.1 * dietary
  );

  return {
    vfmScore,
    scoreBreakdown: {
      affordability,
      portion,
      taste,
      rating: ratingScore,
      dietary,
    },
  };
}

export function buildDeterministicExplanation(
  result: Omit<MealMatchResult, "explanation">,
  query: MealMatchQuery
): string {
  const { menuItem, cost, fitsBudget, matchingBubbleMembers } = result;
  const parts: string[] = [];

  if (fitsBudget) {
    parts.push(
      `Fits your ₹${query.budget} budget at an estimated ₹${cost.estimatedTotal} payable (₹${menuItem.basePrice} food + fees after ₹${cost.discount} offer)`
    );
  } else {
    parts.push(
      `Estimated total is ₹${cost.estimatedTotal}, slightly above your ₹${query.budget} target`
    );
  }

  if (query.hungerLevel === "high" && menuItem.portionScore >= 82) {
    parts.push(`offers a ${menuItem.portionSizeLabel} portion suited for high hunger`);
  } else {
    parts.push(`includes a ${menuItem.portionSizeLabel} serving`);
  }

  if (matchingBubbleMembers && matchingBubbleMembers >= 2) {
    parts.push(
      `${matchingBubbleMembers} campus mates are already ordering here (est. ~₹${cost.potentialPerPersonSaving ?? 0}/person fee drop if pooled)`
    );
  }

  return `${parts.join(", ")}.`;
}

export function rankMealMatches(params: {
  query: MealMatchQuery;
  menuItems: MenuItem[];
  restaurants: Restaurant[];
  openBubbles: DemandBubble[];
}): MealMatchResult[] {
  const { query, menuItems, restaurants, openBubbles } = params;
  const restaurantMap = new Map(restaurants.map((r) => [r.id, r]));

  const candidates: MealMatchResult[] = [];

  for (const item of menuItems) {
    const restaurant = restaurantMap.get(item.restaurantId);
    if (!restaurant) continue;

    const dietaryOk = isDietaryCompatible(item.dietaryType, query.dietaryPreference);
    if (!dietaryOk) continue;

    const periodMatches =
      item.mealPeriod === query.mealPeriod || query.mealPeriod === "dinner";
    if (!periodMatches && item.mealPeriod !== "lunch") continue;

    const matchingBubble = openBubbles.find(
      (b) =>
        b.restaurantId === restaurant.id &&
        (b.status === "open" || b.status === "threshold_met") &&
        new Date(b.expiresAt).getTime() > Date.now()
    );

    const effectiveGroupSize = matchingBubble
      ? matchingBubble.currentMembers + 1
      : undefined;

    const cost = calculateCostBreakdown(item, restaurant, effectiveGroupSize);
    const fitsBudget = cost.estimatedTotal <= query.budget;
    const budgetMargin = query.budget - cost.estimatedTotal;

    const { vfmScore, scoreBreakdown } = calculateValueForMoneyScore({
      estimatedTotal: cost.estimatedTotal,
      budget: query.budget,
      portionScore: item.portionScore,
      hungerLevel: query.hungerLevel,
      itemTags: item.tags,
      tasteTags: query.tasteTags,
      rating: item.rating,
      dietaryCompatible: dietaryOk,
    });

    const partialResult = {
      menuItem: item,
      restaurant,
      cost,
      fitsBudget,
      budgetMargin,
      vfmScore,
      scoreBreakdown,
      matchingBubbleId: matchingBubble?.id,
      matchingBubbleMembers: matchingBubble?.currentMembers,
    };

    candidates.push({
      ...partialResult,
      explanation: buildDeterministicExplanation(partialResult, query),
    });
  }

  return candidates.sort((a, b) => {
    if (a.fitsBudget !== b.fitsBudget) return a.fitsBudget ? -1 : 1;
    return b.vfmScore - a.vfmScore;
  });
}
