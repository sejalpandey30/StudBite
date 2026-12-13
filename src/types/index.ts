export type IntegrationSource = "live_mcp" | "simulated_prototype";
export type MealPeriod = "breakfast" | "lunch" | "snacks" | "dinner" | "late_night";
export type DietaryPreference = "veg" | "non_veg" | "vegan" | "jain" | "egg";
export type HungerLevel = "low" | "medium" | "high";
export type BubbleStatus = "open" | "threshold_met" | "ordering" | "completed" | "expired";
export type OrderType = "food" | "grocery";
export type OrderMode = "individual" | "group";

export interface College {
  id: string;
  name: string;
  shortName: string;
  domain: string;
  city: string;
}

export interface CampusZone {
  id: string;
  collegeId: string;
  name: string;
  zoneType: "hostel" | "academic" | "gate" | "common";
  pickupNote: string;
  adjacentZoneIds: string[];
}

export interface StudentProfile {
  id: string;
  collegeId: string;
  campusZoneId: string;
  fullName: string;
  collegeEmail: string;
  emailVerified: boolean;
  dietaryPreferences: DietaryPreference[];
  tasteTags: string[];
  defaultHungerLevel: HungerLevel;
  role: "student" | "admin";
}

export interface Restaurant {
  id: string;
  externalSwiggyId?: string;
  name: string;
  cuisineTags: string[];
  rating: number;
  avgDeliveryFee: number;
  platformFee: number;
  packagingFee: number;
  minOrderForFreeDelivery: number;
  supportsGroupPooling: boolean;
  etaMinutes: number;
  imageUrl: string;
  dataSource: IntegrationSource;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  itemName: string;
  description: string;
  category: string;
  mealPeriod: MealPeriod;
  dietaryType: DietaryPreference;
  basePrice: number;
  portionSizeLabel: string;
  portionScore: number;
  rating: number;
  tags: string[];
  eligibleDiscount: number;
  imageUrl: string;
  dataSource: IntegrationSource;
}

export interface CostBreakdown {
  foodCost: number;
  deliveryFee: number;
  platformFee: number;
  packagingFee: number;
  taxes: number;
  discount: number;
  estimatedTotal: number;
  pooledEstimatedTotal?: number;
  potentialPerPersonSaving?: number;
}

export interface MealMatchResult {
  menuItem: MenuItem;
  restaurant: Restaurant;
  cost: CostBreakdown;
  fitsBudget: boolean;
  budgetMargin: number;
  vfmScore: number;
  scoreBreakdown: {
    affordability: number;
    portion: number;
    taste: number;
    rating: number;
    dietary: number;
  };
  explanation: string;
  matchingBubbleId?: string;
  matchingBubbleMembers?: number;
}

export interface BubbleMember {
  id: string;
  bubbleId: string;
  userId: string;
  displayAlias: string;
  zoneName: string;
  individualBudget: number;
  selectedItems: {
    menuItemId: string;
    itemName: string;
    quantity: number;
    unitPrice: number;
  }[];
  status: "interested" | "committed" | "ordered_independently" | "left";
  joinedAt: string;
}

export interface DemandBubble {
  id: string;
  collegeId: string;
  creatorId: string;
  restaurantId: string;
  restaurantName: string;
  campusZoneId: string;
  campusZoneName: string;
  mealPeriod: MealPeriod;
  title: string;
  status: BubbleStatus;
  isAnonymousSignal: boolean;
  minThreshold: number;
  targetMembers: number;
  currentMembers: number;
  totalFoodValue: number;
  estimatedPerPersonFeeDrop: number;
  expiresAt: string;
  createdAt: string;
  dataSource: IntegrationSource;
  members: BubbleMember[];
}

export interface BubbleMatchRecommendation {
  bubble: DemandBubble;
  matchScore: number;
  reasons: string[];
  zoneCompatibility: "exact" | "adjacent" | "campus";
}

export interface PantryItem {
  id: string;
  pantryId: string;
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  lowStockThreshold: number;
  estimatedUnitCost: number;
  sharedWithCount: number;
  updatedAt: string;
}

export interface Pantry {
  id: string;
  collegeId: string;
  campusZoneId: string;
  name: string;
  pantryType: "personal" | "shared";
  items: PantryItem[];
}

export interface InstamartProduct {
  id: string;
  name: string;
  category: string;
  unitLabel: string;
  price: number;
  inStock: boolean;
  imageUrl: string;
  dataSource: IntegrationSource;
}

export interface GroceryRequestItem {
  id: string;
  pantryId: string;
  collegeId: string;
  campusZoneId: string;
  campusZoneName: string;
  requestedBy: string;
  requesterName: string;
  itemName: string;
  quantity: number;
  estimatedPrice: number;
  swiggyProductId?: string;
  coordinatedWindowEnd: string;
  status: "open" | "coordinated" | "ordered_independently";
  dataSource: IntegrationSource;
}

export interface CoordinatedDemandOpportunity {
  zoneId: string;
  zoneName: string;
  windowEndsAt: string;
  foodBubbleCount: number;
  groceryRequestCount: number;
  foodCartEstimate: {
    subtotal: number;
    estimatedDeliveryAndFees: number;
    restaurantNames: string[];
    checkoutOwner: string;
  };
  instamartCartEstimate: {
    subtotal: number;
    estimatedDeliveryAndFees: number;
    itemCount: number;
    checkoutOwner: string;
  };
  coordinationNote: string;
  cookVsOrderSuggestions: {
    title: string;
    pantryItemsUsed: string[];
    estimatedCookCost: number;
    comparableOrderCost: number;
    savings: number;
  }[];
  dataSource: IntegrationSource;
}

export interface BudgetConfig {
  userId: string;
  dailyLimit: number;
  weeklyLimit: number;
  monthlyLimit: number;
  alertThresholdPct: number;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  collegeId: string;
  orderType: OrderType;
  orderMode: OrderMode;
  restaurantOrStore: string;
  category: string;
  amount: number;
  feeAmount: number;
  bubbleId?: string;
  notes?: string;
  dataSource: "manual" | "campusbite" | "swiggy_mcp";
  occurredAt: string;
}

export interface SavingsRecord {
  id: string;
  userId: string;
  bubbleId?: string;
  transactionId?: string;
  savingsType: "verified" | "estimated";
  amount: number;
  reason: string;
  createdAt: string;
}

export interface MoneyMapSummary {
  dailySpent: number;
  weeklySpent: number;
  monthlySpent: number;
  budget: BudgetConfig;
  monthlyRemaining: number;
  dailyRemaining: number;
  weeklyRemaining: number;
  foodVsGrocery: {
    food: number;
    grocery: number;
  };
  individualVsGroup: {
    individual: number;
    group: number;
    individualSharePct: number;
  };
  byRestaurant: { name: string; amount: number; count: number }[];
  byCategory: { category: string; amount: number }[];
  verifiedSavingsTotal: number;
  estimatedSavingsTotal: number;
  alerts: { level: "info" | "warning" | "critical"; message: string }[];
  aiInsight: string;
  recentTransactions: TransactionRecord[];
  savingsLedger: SavingsRecord[];
}

export interface AppNotification {
  id: string;
  userId: string;
  type: "bubble_match" | "threshold_met" | "pantry_low" | "budget_alert" | "pantry_coordination";
  title: string;
  body: string;
  actionUrl?: string;
  isRead: boolean;
  createdAt: string;
}
