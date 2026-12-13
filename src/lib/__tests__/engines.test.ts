import { describe, expect, it } from "vitest";
import {
  calculateCostBreakdown,
  calculateValueForMoneyScore,
  rankMealMatches,
} from "../calculations/mealmatch";
import { computeMoneyMapSummary } from "../calculations/moneymap";
import { getDemoDb } from "../data/demo-store";
import { matchDemandBubbles } from "../matching/demand-matcher";
import { buildCoordinatedDemandOpportunity } from "../matching/pantry-coordinator";
import { swiggyMcpAdapter } from "../swiggy-mcp/adapter";

describe("StudBite Deterministic Engines", () => {
  it("computes itemized cost and ranks MealMatch options within a ₹150 budget", () => {
    const db = getDemoDb();
    const results = rankMealMatches({
      query: {
        budget: 150,
        mealPeriod: "dinner",
        dietaryPreference: "veg",
        hungerLevel: "high",
        tasteTags: db.profile.tasteTags,
      },
      menuItems: db.menuItems,
      restaurants: db.restaurants,
      openBubbles: db.bubbles,
    });

    expect(results.length).toBeGreaterThanOrEqual(3);
    const withinBudget = results.filter((r) => r.fitsBudget);
    expect(withinBudget.length).toBeGreaterThanOrEqual(3);

    for (const r of withinBudget) {
      expect(r.cost.estimatedTotal).toBeLessThanOrEqual(150);
      expect(r.vfmScore).toBeGreaterThanOrEqual(0);
      expect(r.vfmScore).toBeLessThanOrEqual(100);
      expect(r.menuItem.dietaryType).not.toBe("non_veg");
    }
  });

  it("matches Value-for-Money weighted formula accurately", () => {
    const { vfmScore, scoreBreakdown } = calculateValueForMoneyScore({
      estimatedTotal: 140,
      budget: 200,
      portionScore: 90,
      hungerLevel: "high",
      itemTags: ["biryani", "spicy"],
      tasteTags: ["biryani"],
      rating: 4.5,
      dietaryCompatible: true,
    });

    const expected = Math.round(
      0.3 * scoreBreakdown.affordability +
        0.25 * scoreBreakdown.portion +
        0.2 * scoreBreakdown.taste +
        0.15 * scoreBreakdown.rating +
        0.1 * scoreBreakdown.dietary
    );
    expect(vfmScore).toBe(expected);
  });

  it("calculates pooled fee drop only when active group size >= 2", () => {
    const db = getDemoDb();
    const solo = calculateCostBreakdown(db.menuItems[0], db.restaurants[0], 1);
    const pooled = calculateCostBreakdown(db.menuItems[0], db.restaurants[0], 3);
    expect(solo.pooledEstimatedTotal).toBeUndefined();
    expect(pooled.pooledEstimatedTotal).toBeDefined();
    expect(pooled.potentialPerPersonSaving).toBeGreaterThan(0);
  });

  it("matches demand bubbles enforcing same-college gate and ranking exact restaurant + zone highest", () => {
    const db = getDemoDb();
    const matches = matchDemandBubbles({
      intent: {
        collegeId: db.profile.collegeId,
        campusZoneId: db.profile.campusZoneId,
        restaurantId: "rest-biryani-atelier",
        mealPeriod: "dinner",
      },
      bubbles: db.bubbles,
      zones: db.zones,
    });

    expect(matches[0].bubble.restaurantId).toBe("rest-biryani-atelier");
    expect(matches[0].zoneCompatibility).toBe("exact");
    expect(matches[0].matchScore).toBeGreaterThanOrEqual(80);

    const otherCollege = matchDemandBubbles({
      intent: {
        collegeId: "other-college",
        campusZoneId: db.profile.campusZoneId,
      },
      bubbles: db.bubbles,
      zones: db.zones,
    });
    expect(otherCollege).toHaveLength(0);
  });

  it("coordinates Food and Instamart carts separately without merging checkouts", () => {
    const db = getDemoDb();
    const opportunity = buildCoordinatedDemandOpportunity({
      collegeId: db.profile.collegeId,
      campusZoneId: db.profile.campusZoneId,
      zones: db.zones,
      bubbles: db.bubbles,
      groceryRequests: db.groceryRequests,
      pantryItems: db.pantry.items,
    });

    expect(opportunity.foodBubbleCount).toBeGreaterThan(0);
    expect(opportunity.groceryRequestCount).toBeGreaterThan(0);
    expect(opportunity.foodCartEstimate.subtotal).toBeGreaterThan(0);
    expect(opportunity.instamartCartEstimate.subtotal).toBeGreaterThan(0);
    expect(opportunity.instamartCartEstimate.checkoutOwner).toContain(
      "cannot merge"
    );
    expect(opportunity.cookVsOrderSuggestions.length).toBeGreaterThan(0);
  });

  it("separates verified vs estimated savings and computes individual order share in MoneyMap", () => {
    const db = getDemoDb();
    const summary = computeMoneyMapSummary({
      transactions: db.transactions,
      budget: db.budget,
      savingsLedger: db.savingsLedger,
    });

    expect(summary.monthlySpent).toBeGreaterThan(0);
    expect(summary.verifiedSavingsTotal).toBe(24);
    expect(summary.estimatedSavingsTotal).toBe(45);
    expect(summary.individualVsGroup.individualSharePct).toBeGreaterThan(50);
  });

  it("tags simulated Swiggy MCP calls transparently", async () => {
    const result = await swiggyMcpAdapter.searchRestaurants({
      query: "Biryani",
    });
    expect(result.ok).toBe(true);
    expect(result.dataSource).toBe("simulated_prototype");
    expect(result.data.length).toBeGreaterThan(0);
  });
});
