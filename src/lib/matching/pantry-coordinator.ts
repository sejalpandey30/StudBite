import type {
  CampusZone,
  CoordinatedDemandOpportunity,
  DemandBubble,
  GroceryRequestItem,
  PantryItem,
} from "@/types";
import { isBubbleActive } from "./demand-matcher";

export function detectLowStockPantryItems(items: PantryItem[]): PantryItem[] {
  return items.filter((item) => item.quantity <= item.lowStockThreshold);
}

export function buildCoordinatedDemandOpportunity(params: {
  collegeId: string;
  campusZoneId: string;
  zones: CampusZone[];
  bubbles: DemandBubble[];
  groceryRequests: GroceryRequestItem[];
  pantryItems: PantryItem[];
  now?: Date;
}): CoordinatedDemandOpportunity {
  const {
    collegeId,
    campusZoneId,
    zones,
    bubbles,
    groceryRequests,
    pantryItems,
    now = new Date(),
  } = params;

  const zone = zones.find((z) => z.id === campusZoneId);
  const compatibleZoneIds = new Set([
    campusZoneId,
    ...(zone?.adjacentZoneIds ?? []),
  ]);

  const activeFoodBubbles = bubbles.filter(
    (b) =>
      b.collegeId === collegeId &&
      compatibleZoneIds.has(b.campusZoneId) &&
      isBubbleActive(b, now)
  );

  const openGroceries = groceryRequests.filter(
    (g) =>
      g.collegeId === collegeId &&
      compatibleZoneIds.has(g.campusZoneId) &&
      g.status !== "ordered_independently"
  );

  const foodSubtotal = activeFoodBubbles.reduce(
    (sum, b) => sum + b.totalFoodValue,
    0
  );
  const instamartSubtotal = openGroceries.reduce(
    (sum, g) => sum + g.estimatedPrice * g.quantity,
    0
  );

  const restaurantNames = Array.from(
    new Set(activeFoodBubbles.map((b) => b.restaurantName))
  );

  const cookVsOrderSuggestions: CoordinatedDemandOpportunity["cookVsOrderSuggestions"] =
    [];

  const hasEggs = pantryItems.some(
    (i) => i.itemName.toLowerCase().includes("egg") && i.quantity >= 2
  );
  const hasBread = pantryItems.some(
    (i) => i.itemName.toLowerCase().includes("bread") && i.quantity >= 1
  );
  const hasNoodles = pantryItems.some(
    (i) => i.itemName.toLowerCase().includes("noodle") && i.quantity >= 1
  );
  const hasRice = pantryItems.some(
    (i) => i.itemName.toLowerCase().includes("rice") && i.quantity >= 0.5
  );

  if (hasEggs && hasBread) {
    cookVsOrderSuggestions.push({
      title: "Hostel Egg Toast + Masala Chai",
      pantryItemsUsed: ["Eggs (2 pcs)", "Brown Bread (4 slices)"],
      estimatedCookCost: 34,
      comparableOrderCost: 145,
      savings: 111,
    });
  }

  if (hasNoodles) {
    cookVsOrderSuggestions.push({
      title: "Veggie Hostel Ramen Bowl",
      pantryItemsUsed: ["Instant Noodles (1 pack)", "Eggs / Pantry Spices"],
      estimatedCookCost: 28,
      comparableOrderCost: 155,
      savings: 127,
    });
  } else if (hasRice) {
    cookVsOrderSuggestions.push({
      title: "Quick Jeera Rice Bowl",
      pantryItemsUsed: ["Basmati Rice", "Pantry Butter & Spices"],
      estimatedCookCost: 30,
      comparableOrderCost: 149,
      savings: 119,
    });
  }

  const nextWindow =
    openGroceries[0]?.coordinatedWindowEnd ??
    activeFoodBubbles[0]?.expiresAt ??
    new Date(now.getTime() + 25 * 60000).toISOString();

  return {
    zoneId: campusZoneId,
    zoneName: zone?.name ?? "Campus Zone",
    windowEndsAt: nextWindow,
    foodBubbleCount: activeFoodBubbles.length,
    groceryRequestCount: openGroceries.length,
    foodCartEstimate: {
      subtotal: foodSubtotal,
      estimatedDeliveryAndFees: activeFoodBubbles.length > 0 ? 45 : 0,
      restaurantNames,
      checkoutOwner: "Each student checks out independently via Swiggy Food",
    },
    instamartCartEstimate: {
      subtotal: instamartSubtotal,
      estimatedDeliveryAndFees: openGroceries.length > 0 ? 25 : 0,
      itemCount: openGroceries.reduce((sum, g) => sum + g.quantity, 0),
      checkoutOwner: "Separate Instamart cart (cannot merge with Food MCP)",
    },
    coordinationNote:
      "Swiggy Food and Instamart run on separate carts and sessions. StudBite coordinates timing and pickup zone without falsely merging checkouts.",
    cookVsOrderSuggestions,
    dataSource: "simulated_prototype",
  };
}
