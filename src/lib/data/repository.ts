import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getDemoDb } from "@/lib/data/demo-store";
import { getEnvStatus } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AppNotification,
  BudgetConfig,
  CampusZone,
  College,
  DemandBubble,
  DietaryPreference,
  GroceryRequestItem,
  HungerLevel,
  MealPeriod,
  MenuItem,
  OrderMode,
  OrderType,
  Pantry,
  PantryItem,
  Restaurant,
  SavingsRecord,
  StudentProfile,
  TransactionRecord,
} from "@/types";

export interface RepoContext {
  mode: "live" | "demo";
  supabase: SupabaseClient | null;
  userId: string;
}

export async function getRepoContext(): Promise<RepoContext> {
  const env = getEnvStatus();
  if (env.mode === "live") {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        return { mode: "live", supabase, userId: user.id };
      }
      return { mode: "live", supabase, userId: "" };
    }
  }
  return {
    mode: "demo",
    supabase: null,
    userId: getDemoDb().profile.id,
  };
}

export async function ensureStudentProfile(
  supabase: SupabaseClient,
  user: User
): Promise<void> {
  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (existing) return;

  const email = user.email ?? "student@nitcampus.edu.in";
  const domain = email.split("@")[1] ?? "";

  const { data: colleges } = await supabase
    .from("colleges")
    .select("id, domain")
    .limit(10);

  const matchedCollege =
    colleges?.find((c) => c.domain.toLowerCase() === domain.toLowerCase()) ??
    colleges?.[0];

  if (!matchedCollege) return;

  const { data: zones } = await supabase
    .from("campus_zones")
    .select("id")
    .eq("college_id", matchedCollege.id)
    .limit(1);

  const fullName =
    (user.user_metadata?.full_name as string | undefined) ??
    email.split("@")[0].replace(/[._]/g, " ");

  await supabase.from("profiles").insert({
    id: user.id,
    college_id: matchedCollege.id,
    campus_zone_id: zones?.[0]?.id ?? null,
    full_name: fullName,
    college_email: email,
    email_verified: Boolean(user.email_confirmed_at),
    dietary_preferences: ["veg"],
    taste_tags: ["north_indian", "biryani", "filling"],
    default_hunger_level: "medium",
    role: "student",
  });

  await supabase.from("budgets").insert({
    user_id: user.id,
    daily_limit: 220,
    weekly_limit: 1400,
    monthly_limit: 5500,
    alert_threshold_pct: 80,
  });
}

export async function getStudentWorkspaceData(ctx: RepoContext): Promise<{
  profile: StudentProfile;
  college: College;
  zones: CampusZone[];
  budget: BudgetConfig;
}> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    return {
      profile: db.profile,
      college: db.colleges[0],
      zones: db.zones,
      budget: db.budget,
    };
  }

  const { data: profRow } = await ctx.supabase
    .from("profiles")
    .select("*")
    .eq("id", ctx.userId)
    .maybeSingle();

  const { data: colleges } = await ctx.supabase.from("colleges").select("*");
  const collegeRow =
    colleges?.find((c) => c.id === profRow?.college_id) ?? colleges?.[0];

  const { data: zoneRows } = await ctx.supabase
    .from("campus_zones")
    .select("*")
    .eq("college_id", collegeRow?.id ?? "");

  const { data: budgetRow } = await ctx.supabase
    .from("budgets")
    .select("*")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  if (!profRow || !collegeRow) {
    const db = getDemoDb();
    return {
      profile: db.profile,
      college: db.colleges[0],
      zones: db.zones,
      budget: db.budget,
    };
  }

  return {
    profile: {
      id: profRow.id,
      collegeId: profRow.college_id,
      campusZoneId: profRow.campus_zone_id ?? zoneRows?.[0]?.id ?? "",
      fullName: profRow.full_name,
      collegeEmail: profRow.college_email,
      emailVerified: Boolean(profRow.email_verified),
      dietaryPreferences: (profRow.dietary_preferences ?? ["veg"]) as DietaryPreference[],
      tasteTags: profRow.taste_tags ?? [],
      defaultHungerLevel: (profRow.default_hunger_level ?? "medium") as HungerLevel,
      role: (profRow.role ?? "student") as "student" | "admin",
    },
    college: {
      id: collegeRow.id,
      name: collegeRow.name,
      shortName: collegeRow.short_name,
      domain: collegeRow.domain,
      city: collegeRow.city,
    },
    zones: (zoneRows ?? []).map((z) => ({
      id: z.id,
      collegeId: z.college_id,
      name: z.name,
      zoneType: z.zone_type,
      pickupNote: z.pickup_note ?? "",
      adjacentZoneIds: z.adjacent_zone_ids ?? [],
    })),
    budget: {
      userId: ctx.userId,
      dailyLimit: Number(budgetRow?.daily_limit ?? 220),
      weeklyLimit: Number(budgetRow?.weekly_limit ?? 1400),
      monthlyLimit: Number(budgetRow?.monthly_limit ?? 5500),
      alertThresholdPct: Number(budgetRow?.alert_threshold_pct ?? 80),
    },
  };
}

export async function updateStudentProfile(
  ctx: RepoContext,
  patch: {
    fullName?: string;
    collegeEmail?: string;
    campusZoneId?: string;
    dietaryPreferences?: DietaryPreference[];
    tasteTags?: string[];
    defaultHungerLevel?: HungerLevel;
    dailyLimit?: number;
    weeklyLimit?: number;
    monthlyLimit?: number;
  }
) {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    if (patch.fullName) db.profile.fullName = patch.fullName;
    if (patch.collegeEmail) {
      db.profile.collegeEmail = patch.collegeEmail;
      db.profile.emailVerified = patch.collegeEmail.endsWith(
        `@${db.colleges[0].domain}`
      );
    }
    if (patch.campusZoneId) db.profile.campusZoneId = patch.campusZoneId;
    if (patch.dietaryPreferences)
      db.profile.dietaryPreferences = patch.dietaryPreferences;
    if (patch.tasteTags) db.profile.tasteTags = patch.tasteTags;
    if (patch.defaultHungerLevel)
      db.profile.defaultHungerLevel = patch.defaultHungerLevel;
    if (patch.dailyLimit) db.budget.dailyLimit = patch.dailyLimit;
    if (patch.weeklyLimit) db.budget.weeklyLimit = patch.weeklyLimit;
    if (patch.monthlyLimit) db.budget.monthlyLimit = patch.monthlyLimit;
    return { profile: db.profile, budget: db.budget };
  }

  const profilePatch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.fullName) profilePatch.full_name = patch.fullName;
  if (patch.collegeEmail) profilePatch.college_email = patch.collegeEmail;
  if (patch.campusZoneId) profilePatch.campus_zone_id = patch.campusZoneId;
  if (patch.dietaryPreferences)
    profilePatch.dietary_preferences = patch.dietaryPreferences;
  if (patch.tasteTags) profilePatch.taste_tags = patch.tasteTags;
  if (patch.defaultHungerLevel)
    profilePatch.default_hunger_level = patch.defaultHungerLevel;

  await ctx.supabase
    .from("profiles")
    .update(profilePatch)
    .eq("id", ctx.userId);

  if (patch.dailyLimit || patch.weeklyLimit || patch.monthlyLimit) {
    await ctx.supabase.from("budgets").upsert({
      user_id: ctx.userId,
      ...(patch.dailyLimit ? { daily_limit: patch.dailyLimit } : {}),
      ...(patch.weeklyLimit ? { weekly_limit: patch.weeklyLimit } : {}),
      ...(patch.monthlyLimit ? { monthly_limit: patch.monthlyLimit } : {}),
      updated_at: new Date().toISOString(),
    });
  }

  const refreshed = await getStudentWorkspaceData(ctx);
  return { profile: refreshed.profile, budget: refreshed.budget };
}

export async function getCatalogData(ctx: RepoContext): Promise<{
  restaurants: Restaurant[];
  menuItems: MenuItem[];
}> {
  if (ctx.mode === "demo" || !ctx.supabase) {
    const db = getDemoDb();
    return { restaurants: db.restaurants, menuItems: db.menuItems };
  }

  const [{ data: restRows }, { data: menuRows }] = await Promise.all([
    ctx.supabase.from("restaurants").select("*"),
    ctx.supabase.from("menu_cache").select("*"),
  ]);

  if (!restRows?.length) {
    const db = getDemoDb();
    return { restaurants: db.restaurants, menuItems: db.menuItems };
  }

  const restMap = new Map(restRows.map((r) => [r.id, r]));

  const restaurants: Restaurant[] = restRows.map((r) => ({
    id: r.id,
    externalSwiggyId: r.external_swiggy_id ?? undefined,
    name: r.name,
    cuisineTags: r.cuisine_tags ?? [],
    rating: Number(r.rating ?? 4.2),
    avgDeliveryFee: Number(r.avg_delivery_fee ?? 30),
    platformFee: Number(r.platform_fee ?? 6),
    packagingFee: Number(r.packaging_fee ?? 8),
    minOrderForFreeDelivery: Number(r.min_order_for_free_delivery ?? 399),
    supportsGroupPooling: Boolean(r.supports_group_pooling),
    etaMinutes: Number(r.eta_minutes ?? 25),
    imageUrl: r.image_url ?? "/images/dish-veg-thali.jpg",
    dataSource: r.data_source ?? "simulated_prototype",
  }));

  const menuItems: MenuItem[] = (menuRows ?? []).map((m) => ({
    id: m.id,
    restaurantId: m.restaurant_id,
    restaurantName: restMap.get(m.restaurant_id)?.name ?? "Restaurant",
    itemName: m.item_name,
    description: m.description ?? "",
    category: m.category,
    mealPeriod: m.meal_period,
    dietaryType: m.dietary_type,
    basePrice: Number(m.base_price),
    portionSizeLabel: m.portion_size_label ?? "Regular",
    portionScore: Number(m.portion_score ?? 75),
    rating: Number(m.rating ?? 4.2),
    tags: m.tags ?? [],
    eligibleDiscount: Number(m.eligible_discount ?? 0),
    imageUrl: m.image_url ?? "/images/dish-veg-thali.jpg",
    dataSource: m.data_source ?? "simulated_prototype",
  }));

  return { restaurants, menuItems };
}

export async function getActiveBubbles(ctx: RepoContext): Promise<DemandBubble[]> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    return getDemoDb().bubbles;
  }

  const [{ data: bubbleRows }, { data: memberRows }, { data: restRows }, { data: zoneRows }] =
    await Promise.all([
      ctx.supabase
        .from("demand_bubbles")
        .select("*")
        .in("status", ["open", "threshold_met", "ordering"])
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }),
      ctx.supabase.from("bubble_members").select("*"),
      ctx.supabase.from("restaurants").select("id, name"),
      ctx.supabase.from("campus_zones").select("id, name"),
    ]);

  const restMap = new Map((restRows ?? []).map((r) => [r.id, r.name]));
  const zoneMap = new Map((zoneRows ?? []).map((z) => [z.id, z.name]));

  return (bubbleRows ?? []).map((b) => {
    const members = (memberRows ?? [])
      .filter((m) => m.bubble_id === b.id && m.status !== "left")
      .map((m) => ({
        id: m.id,
        bubbleId: m.bubble_id,
        userId: m.user_id,
        displayAlias: m.display_alias ?? "Campus Student",
        zoneName: zoneMap.get(b.campus_zone_id) ?? "Campus Zone",
        individualBudget: Number(m.individual_budget ?? 150),
        selectedItems: Array.isArray(m.selected_items) ? m.selected_items : [],
        status: m.status,
        joinedAt: m.joined_at,
      }));

    return {
      id: b.id,
      collegeId: b.college_id,
      creatorId: b.creator_id ?? "",
      restaurantId: b.restaurant_id,
      restaurantName: restMap.get(b.restaurant_id) ?? b.restaurant_id,
      campusZoneId: b.campus_zone_id ?? "",
      campusZoneName: zoneMap.get(b.campus_zone_id) ?? "Campus Zone",
      mealPeriod: b.meal_period,
      title: b.title,
      status: b.status,
      isAnonymousSignal: Boolean(b.is_anonymous_signal),
      minThreshold: Number(b.min_threshold ?? 2),
      targetMembers: Number(b.target_members ?? 4),
      currentMembers: Number(b.current_members ?? members.length),
      totalFoodValue: Number(b.total_food_value ?? 0),
      estimatedPerPersonFeeDrop: Number(b.estimated_per_person_fee_drop ?? 0),
      expiresAt: b.expires_at,
      createdAt: b.created_at,
      dataSource: "simulated_prototype",
      members,
    };
  });
}

export async function createDemandBubbleRecord(
  ctx: RepoContext,
  input: {
    restaurantId: string;
    campusZoneId?: string;
    mealPeriod: MealPeriod;
    title: string;
    targetMembers: number;
    minThreshold: number;
    expiresInMinutes: number;
    isAnonymousSignal: boolean;
    individualBudget: number;
    selectedItemId?: string;
  }
): Promise<DemandBubble> {
  const { profile, zones } = await getStudentWorkspaceData(ctx);
  const { restaurants, menuItems } = await getCatalogData(ctx);
  const restaurant = restaurants.find((r) => r.id === input.restaurantId);
  if (!restaurant) throw new Error("Restaurant not found");

  const zoneId = input.campusZoneId ?? profile.campusZoneId;
  const zone = zones.find((z) => z.id === zoneId) ?? zones[0];
  const selectedMenu = input.selectedItemId
    ? menuItems.find((m) => m.id === input.selectedItemId)
    : menuItems.find((m) => m.restaurantId === restaurant.id);

  const itemPrice = selectedMenu?.basePrice ?? input.individualBudget;
  const expiresAt = new Date(
    Date.now() + input.expiresInMinutes * 60_000
  ).toISOString();

  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    const bubbleId = `bubble-${Date.now()}`;
    const newBubble: DemandBubble = {
      id: bubbleId,
      collegeId: profile.collegeId,
      creatorId: profile.id,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      campusZoneId: zone.id,
      campusZoneName: zone.name,
      mealPeriod: input.mealPeriod,
      title: input.title,
      status: "open",
      isAnonymousSignal: input.isAnonymousSignal,
      minThreshold: input.minThreshold,
      targetMembers: input.targetMembers,
      currentMembers: 1,
      totalFoodValue: itemPrice,
      estimatedPerPersonFeeDrop: Math.round(restaurant.avgDeliveryFee / 2),
      expiresAt,
      createdAt: new Date().toISOString(),
      dataSource: "simulated_prototype",
      members: [
        {
          id: `bm-${Date.now()}`,
          bubbleId,
          userId: profile.id,
          displayAlias: input.isAnonymousSignal
            ? `Anonymous Student (${zone.name})`
            : profile.fullName,
          zoneName: zone.name,
          individualBudget: input.individualBudget,
          selectedItems: selectedMenu
            ? [
                {
                  menuItemId: selectedMenu.id,
                  itemName: selectedMenu.itemName,
                  quantity: 1,
                  unitPrice: selectedMenu.basePrice,
                },
              ]
            : [],
          status: input.isAnonymousSignal ? "interested" : "committed",
          joinedAt: new Date().toISOString(),
        },
      ],
    };
    db.bubbles.unshift(newBubble);
    return newBubble;
  }

  const { data: inserted, error } = await ctx.supabase
    .from("demand_bubbles")
    .insert({
      college_id: profile.collegeId,
      creator_id: ctx.userId,
      restaurant_id: restaurant.id,
      campus_zone_id: zone.id,
      meal_period: input.mealPeriod,
      title: input.title,
      status: "open",
      is_anonymous_signal: input.isAnonymousSignal,
      min_threshold: input.minThreshold,
      target_members: input.targetMembers,
      current_members: 1,
      total_food_value: itemPrice,
      estimated_per_person_fee_drop: Math.round(restaurant.avgDeliveryFee / 2),
      expires_at: expiresAt,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    throw new Error(error?.message ?? "Failed to create bubble");
  }

  const selectedItems = selectedMenu
    ? [
        {
          menuItemId: selectedMenu.id,
          itemName: selectedMenu.itemName,
          quantity: 1,
          unitPrice: selectedMenu.basePrice,
        },
      ]
    : [];

  await ctx.supabase.from("bubble_members").insert({
    bubble_id: inserted.id,
    user_id: ctx.userId,
    display_alias: input.isAnonymousSignal
      ? `Anonymous Student (${zone.name})`
      : profile.fullName,
    individual_budget: input.individualBudget,
    selected_items: selectedItems,
    status: input.isAnonymousSignal ? "interested" : "committed",
  });

  const bubbles = await getActiveBubbles(ctx);
  return bubbles.find((b) => b.id === inserted.id) ?? bubbles[0];
}

export async function joinOrLeaveBubbleRecord(
  ctx: RepoContext,
  bubbleId: string,
  input: {
    action: "join" | "leave" | "update_items";
    individualBudget: number;
    menuItemId?: string;
    quantity: number;
    status: "interested" | "committed";
  }
): Promise<DemandBubble | null> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    const bubble = db.bubbles.find((b) => b.id === bubbleId);
    if (!bubble) return null;

    const userId = db.profile.id;
    const zone =
      db.zones.find((z) => z.id === db.profile.campusZoneId) ?? db.zones[0];

    if (input.action === "leave") {
      bubble.members = bubble.members.filter((m) => m.userId !== userId);
      bubble.currentMembers = bubble.members.length;
      bubble.totalFoodValue = bubble.members.reduce(
        (sum, m) =>
          sum +
          m.selectedItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
        0
      );
      bubble.status =
        bubble.currentMembers >= bubble.minThreshold ? "threshold_met" : "open";
      return bubble;
    }

    const menuItem = input.menuItemId
      ? db.menuItems.find((m) => m.id === input.menuItemId)
      : db.menuItems.find((m) => m.restaurantId === bubble.restaurantId);

    const selectedItems = menuItem
      ? [
          {
            menuItemId: menuItem.id,
            itemName: menuItem.itemName,
            quantity: input.quantity,
            unitPrice: menuItem.basePrice,
          },
        ]
      : [];

    const existing = bubble.members.find((m) => m.userId === userId);
    if (existing) {
      existing.individualBudget = input.individualBudget;
      if (selectedItems.length > 0) existing.selectedItems = selectedItems;
      existing.status = input.status;
    } else {
      bubble.members.push({
        id: `bm-${Date.now()}`,
        bubbleId: bubble.id,
        userId,
        displayAlias: `${db.profile.fullName} (You)`,
        zoneName: zone.name,
        individualBudget: input.individualBudget,
        selectedItems,
        status: input.status,
        joinedAt: new Date().toISOString(),
      });
    }

    bubble.currentMembers = bubble.members.length;
    bubble.totalFoodValue = bubble.members.reduce(
      (sum, m) =>
        sum +
        m.selectedItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
      0
    );

    const restaurant = db.restaurants.find((r) => r.id === bubble.restaurantId);
    if (restaurant && bubble.currentMembers > 1) {
      const soloFee = restaurant.avgDeliveryFee;
      const pooledFee = Math.round(soloFee / bubble.currentMembers);
      bubble.estimatedPerPersonFeeDrop = Math.max(0, soloFee - pooledFee);
    }

    if (bubble.currentMembers >= bubble.minThreshold) {
      bubble.status = "threshold_met";
      db.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId,
        type: "threshold_met",
        title: `Threshold reached: ${bubble.title} (${bubble.currentMembers} students)`,
        body: `Total pool value is ₹${bubble.totalFoodValue} at ${bubble.restaurantName}. Each student retains their own items and checkout.`,
        actionUrl: `/campus/${bubble.id}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    }

    return bubble;
  }

  const bubbles = await getActiveBubbles(ctx);
  const bubble = bubbles.find((b) => b.id === bubbleId);
  if (!bubble) return null;

  const { profile } = await getStudentWorkspaceData(ctx);
  const { restaurants, menuItems } = await getCatalogData(ctx);

  if (input.action === "leave") {
    await ctx.supabase
      .from("bubble_members")
      .delete()
      .eq("bubble_id", bubbleId)
      .eq("user_id", ctx.userId);
  } else {
    const menuItem = input.menuItemId
      ? menuItems.find((m) => m.id === input.menuItemId)
      : menuItems.find((m) => m.restaurantId === bubble.restaurantId);

    const selectedItems = menuItem
      ? [
          {
            menuItemId: menuItem.id,
            itemName: menuItem.itemName,
            quantity: input.quantity,
            unitPrice: menuItem.basePrice,
          },
        ]
      : [];

    await ctx.supabase.from("bubble_members").upsert(
      {
        bubble_id: bubbleId,
        user_id: ctx.userId,
        display_alias: `${profile.fullName} (You)`,
        individual_budget: input.individualBudget,
        selected_items: selectedItems,
        status: input.status,
      },
      { onConflict: "bubble_id,user_id" }
    );
  }

  const refreshed = await getActiveBubbles(ctx);
  const target = refreshed.find((b) => b.id === bubbleId);
  if (!target) return null;

  const totalFoodValue = target.members.reduce(
    (sum, m) =>
      sum + m.selectedItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0),
    0
  );
  const currentMembers = target.members.length;
  const rest = restaurants.find((r) => r.id === target.restaurantId);
  const estimatedDrop =
    rest && currentMembers > 1
      ? Math.max(
          0,
          rest.avgDeliveryFee - Math.round(rest.avgDeliveryFee / currentMembers)
        )
      : 0;
  const nextStatus =
    currentMembers >= target.minThreshold ? "threshold_met" : "open";

  await ctx.supabase
    .from("demand_bubbles")
    .update({
      current_members: currentMembers,
      total_food_value: totalFoodValue,
      estimated_per_person_fee_drop: estimatedDrop,
      status: nextStatus,
    })
    .eq("id", bubbleId);

  if (nextStatus === "threshold_met" && input.action !== "leave") {
    await ctx.supabase.from("notifications").insert({
      user_id: ctx.userId,
      type: "threshold_met",
      title: `Threshold reached: ${target.title} (${currentMembers} students)`,
      body: `Total pool value is ₹${totalFoodValue} at ${target.restaurantName}. Each student retains their own items and checkout.`,
      action_url: `/campus/${target.id}`,
    });
  }

  const finalBubbles = await getActiveBubbles(ctx);
  return finalBubbles.find((b) => b.id === bubbleId) ?? null;
}

export async function getPantryAndGroceryData(ctx: RepoContext): Promise<{
  pantry: Pantry;
  groceryRequests: GroceryRequestItem[];
}> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    return { pantry: db.pantry, groceryRequests: db.groceryRequests };
  }

  const { profile, zones } = await getStudentWorkspaceData(ctx);
  const zoneMap = new Map(zones.map((z) => [z.id, z.name]));

  const { data: pantryRows } = await ctx.supabase
    .from("pantries")
    .select("*")
    .eq("college_id", profile.collegeId)
    .limit(1);

  let pantryRow = pantryRows?.[0];
  if (!pantryRow) {
    const { data: created } = await ctx.supabase
      .from("pantries")
      .insert({
        college_id: profile.collegeId,
        campus_zone_id: profile.campusZoneId,
        name: "My Campus Pantry",
        pantry_type: "shared",
        owner_id: ctx.userId,
      })
      .select("*")
      .single();
    pantryRow = created;
  }

  const [{ data: itemRows }, { data: groceryRows }] = await Promise.all([
    ctx.supabase
      .from("pantry_items")
      .select("*")
      .eq("pantry_id", pantryRow?.id ?? ""),
    ctx.supabase
      .from("grocery_lists")
      .select("*")
      .eq("college_id", profile.collegeId)
      .order("created_at", { ascending: false }),
  ]);

  return {
    pantry: {
      id: pantryRow?.id ?? "pantry-default",
      collegeId: profile.collegeId,
      campusZoneId: pantryRow?.campus_zone_id ?? profile.campusZoneId,
      name: pantryRow?.name ?? "Hostel Shared Pantry",
      pantryType: pantryRow?.pantry_type ?? "shared",
      items: (itemRows ?? []).map((i) => ({
        id: i.id,
        pantryId: i.pantry_id,
        itemName: i.item_name,
        category: i.category,
        quantity: Number(i.quantity),
        unit: i.unit,
        lowStockThreshold: Number(i.low_stock_threshold ?? 1),
        estimatedUnitCost: Number(i.estimated_unit_cost ?? 40),
        sharedWithCount: Number(i.shared_with_count ?? 1),
        updatedAt: i.updated_at,
      })),
    },
    groceryRequests: (groceryRows ?? []).map((g) => ({
      id: g.id,
      pantryId: g.pantry_id,
      collegeId: g.college_id,
      campusZoneId: g.campus_zone_id ?? profile.campusZoneId,
      campusZoneName: zoneMap.get(g.campus_zone_id) ?? "Campus Zone",
      requestedBy: g.requested_by ?? "",
      requesterName: g.requester_name,
      itemName: g.item_name,
      quantity: Number(g.quantity),
      estimatedPrice: Number(g.estimated_price),
      swiggyProductId: g.swiggy_product_id ?? undefined,
      coordinatedWindowEnd: g.coordinated_window_end,
      status: g.status,
      dataSource: g.data_source ?? "simulated_prototype",
    })),
  };
}

export async function addPantryItemRecord(
  ctx: RepoContext,
  input: {
    itemName: string;
    category: string;
    quantity: number;
    unit: string;
    lowStockThreshold: number;
    estimatedUnitCost: number;
    sharedWithCount: number;
  }
): Promise<PantryItem> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    const newItem: PantryItem = {
      id: `pi-${Date.now()}`,
      pantryId: db.pantry.id,
      ...input,
      updatedAt: new Date().toISOString(),
    };
    db.pantry.items.unshift(newItem);
    return newItem;
  }

  const { pantry } = await getPantryAndGroceryData(ctx);
  const { data, error } = await ctx.supabase
    .from("pantry_items")
    .insert({
      pantry_id: pantry.id,
      item_name: input.itemName,
      category: input.category,
      quantity: input.quantity,
      unit: input.unit,
      low_stock_threshold: input.lowStockThreshold,
      estimated_unit_cost: input.estimatedUnitCost,
      shared_with_count: input.sharedWithCount,
      last_updated_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Failed to add item");
  return {
    id: data.id,
    pantryId: data.pantry_id,
    itemName: data.item_name,
    category: data.category,
    quantity: Number(data.quantity),
    unit: data.unit,
    lowStockThreshold: Number(data.low_stock_threshold),
    estimatedUnitCost: Number(data.estimated_unit_cost),
    sharedWithCount: Number(data.shared_with_count),
    updatedAt: data.updated_at,
  };
}

export async function adjustPantryItemQuantity(
  ctx: RepoContext,
  pantryItemId: string,
  delta: number
): Promise<PantryItem | null> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    const target = db.pantry.items.find((i) => i.id === pantryItemId);
    if (!target) return null;
    target.quantity = Math.max(0, Number((target.quantity + delta).toFixed(2)));
    target.updatedAt = new Date().toISOString();
    return target;
  }

  const { data: existing } = await ctx.supabase
    .from("pantry_items")
    .select("*")
    .eq("id", pantryItemId)
    .maybeSingle();
  if (!existing) return null;

  const nextQty = Math.max(
    0,
    Number((Number(existing.quantity) + delta).toFixed(2))
  );
  const { data } = await ctx.supabase
    .from("pantry_items")
    .update({
      quantity: nextQty,
      last_updated_by: ctx.userId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", pantryItemId)
    .select("*")
    .single();

  if (!data) return null;
  return {
    id: data.id,
    pantryId: data.pantry_id,
    itemName: data.item_name,
    category: data.category,
    quantity: Number(data.quantity),
    unit: data.unit,
    lowStockThreshold: Number(data.low_stock_threshold),
    estimatedUnitCost: Number(data.estimated_unit_cost),
    sharedWithCount: Number(data.shared_with_count),
    updatedAt: data.updated_at,
  };
}

export async function addGroceryRequestRecord(
  ctx: RepoContext,
  input: {
    itemName: string;
    quantity: number;
    estimatedPrice: number;
    swiggyProductId?: string;
  }
): Promise<GroceryRequestItem> {
  const { profile, zones } = await getStudentWorkspaceData(ctx);
  const zone = zones.find((z) => z.id === profile.campusZoneId) ?? zones[0];
  const windowEnd = new Date(Date.now() + 20 * 60_000).toISOString();

  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    const request: GroceryRequestItem = {
      id: `gr-${Date.now()}`,
      pantryId: db.pantry.id,
      collegeId: profile.collegeId,
      campusZoneId: zone.id,
      campusZoneName: zone.name,
      requestedBy: profile.id,
      requesterName: `${profile.fullName} (You)`,
      itemName: input.itemName,
      quantity: input.quantity,
      estimatedPrice: input.estimatedPrice,
      swiggyProductId: input.swiggyProductId,
      coordinatedWindowEnd: windowEnd,
      status: "coordinated",
      dataSource: "simulated_prototype",
    };
    db.groceryRequests.unshift(request);
    return request;
  }

  const { pantry } = await getPantryAndGroceryData(ctx);
  const { data, error } = await ctx.supabase
    .from("grocery_lists")
    .insert({
      pantry_id: pantry.id,
      college_id: profile.collegeId,
      campus_zone_id: zone.id,
      requested_by: ctx.userId,
      requester_name: `${profile.fullName} (You)`,
      item_name: input.itemName,
      quantity: input.quantity,
      estimated_price: input.estimatedPrice,
      swiggy_product_id: input.swiggyProductId ?? null,
      coordinated_window_end: windowEnd,
      status: "coordinated",
      data_source: "simulated_prototype",
    })
    .select("*")
    .single();

  if (error || !data) throw new Error(error?.message ?? "Grocery error");
  return {
    id: data.id,
    pantryId: data.pantry_id,
    collegeId: data.college_id,
    campusZoneId: data.campus_zone_id,
    campusZoneName: zone.name,
    requestedBy: data.requested_by,
    requesterName: data.requester_name,
    itemName: data.item_name,
    quantity: Number(data.quantity),
    estimatedPrice: Number(data.estimated_price),
    swiggyProductId: data.swiggy_product_id ?? undefined,
    coordinatedWindowEnd: data.coordinated_window_end,
    status: data.status,
    dataSource: data.data_source,
  };
}

export async function getMoneyMapRecords(ctx: RepoContext): Promise<{
  transactions: TransactionRecord[];
  budget: BudgetConfig;
  savingsLedger: SavingsRecord[];
}> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    return {
      transactions: db.transactions,
      budget: db.budget,
      savingsLedger: db.savingsLedger,
    };
  }

  const [{ budget }, { data: txRows }, { data: savRows }] = await Promise.all([
    getStudentWorkspaceData(ctx),
    ctx.supabase
      .from("transactions")
      .select("*")
      .eq("user_id", ctx.userId)
      .order("occurred_at", { ascending: false }),
    ctx.supabase
      .from("savings_records")
      .select("*")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false }),
  ]);

  return {
    budget,
    transactions: (txRows ?? []).map((t) => ({
      id: t.id,
      userId: t.user_id,
      collegeId: t.college_id,
      orderType: t.order_type,
      orderMode: t.order_mode,
      restaurantOrStore: t.restaurant_or_store,
      category: t.category,
      amount: Number(t.amount),
      feeAmount: Number(t.fee_amount ?? 0),
      bubbleId: t.bubble_id ?? undefined,
      notes: t.notes ?? undefined,
      dataSource: t.data_source ?? "manual",
      occurredAt: t.occurred_at,
    })),
    savingsLedger: (savRows ?? []).map((s) => ({
      id: s.id,
      userId: s.user_id,
      bubbleId: s.bubble_id ?? undefined,
      transactionId: s.transaction_id ?? undefined,
      savingsType: s.savings_type,
      amount: Number(s.amount),
      reason: s.reason,
      createdAt: s.created_at,
    })),
  };
}

export async function recordTransactionAndSavings(
  ctx: RepoContext,
  input: {
    orderType: OrderType;
    orderMode: OrderMode;
    restaurantOrStore: string;
    category: string;
    amount: number;
    feeAmount: number;
    bubbleId?: string;
    notes?: string;
    estimatedSaving?: number;
    verifiedSaving?: number;
  }
): Promise<TransactionRecord> {
  const { profile } = await getStudentWorkspaceData(ctx);

  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    const tx: TransactionRecord = {
      id: `tx-${Date.now()}`,
      userId: profile.id,
      collegeId: profile.collegeId,
      orderType: input.orderType,
      orderMode: input.orderMode,
      restaurantOrStore: input.restaurantOrStore,
      category: input.category,
      amount: input.amount,
      feeAmount: input.feeAmount,
      bubbleId: input.bubbleId,
      notes: input.notes,
      dataSource: input.bubbleId ? "campusbite" : "manual",
      occurredAt: new Date().toISOString(),
    };
    db.transactions.unshift(tx);

    if (input.verifiedSaving && input.verifiedSaving > 0) {
      db.savingsLedger.unshift({
        id: `sav-v-${Date.now()}`,
        userId: profile.id,
        bubbleId: input.bubbleId,
        transactionId: tx.id,
        savingsType: "verified",
        amount: input.verifiedSaving,
        reason: "Confirmed coupon / fee reduction applied at checkout",
        createdAt: new Date().toISOString(),
      });
    }
    if (input.estimatedSaving && input.estimatedSaving > 0) {
      db.savingsLedger.unshift({
        id: `sav-e-${Date.now()}`,
        userId: profile.id,
        bubbleId: input.bubbleId,
        transactionId: tx.id,
        savingsType: "estimated",
        amount: input.estimatedSaving,
        reason: "Estimated per-person delivery drop from pooled demand",
        createdAt: new Date().toISOString(),
      });
    }
    return tx;
  }

  const { data: txRow, error } = await ctx.supabase
    .from("transactions")
    .insert({
      user_id: ctx.userId,
      college_id: profile.collegeId,
      order_type: input.orderType,
      order_mode: input.orderMode,
      restaurant_or_store: input.restaurantOrStore,
      category: input.category,
      amount: input.amount,
      fee_amount: input.feeAmount,
      bubble_id: input.bubbleId ?? null,
      notes: input.notes ?? null,
      data_source: input.bubbleId ? "campusbite" : "manual",
    })
    .select("*")
    .single();

  if (error || !txRow) {
    throw new Error(error?.message ?? "Failed to record transaction");
  }

  if (input.verifiedSaving && input.verifiedSaving > 0) {
    await ctx.supabase.from("savings_records").insert({
      user_id: ctx.userId,
      bubble_id: input.bubbleId ?? null,
      transaction_id: txRow.id,
      savings_type: "verified",
      amount: input.verifiedSaving,
      reason: "Confirmed coupon / fee reduction applied at checkout",
    });
  }

  if (input.estimatedSaving && input.estimatedSaving > 0) {
    await ctx.supabase.from("savings_records").insert({
      user_id: ctx.userId,
      bubble_id: input.bubbleId ?? null,
      transaction_id: txRow.id,
      savings_type: "estimated",
      amount: input.estimatedSaving,
      reason: "Estimated per-person delivery drop from pooled demand",
    });
  }

  return {
    id: txRow.id,
    userId: txRow.user_id,
    collegeId: txRow.college_id,
    orderType: txRow.order_type,
    orderMode: txRow.order_mode,
    restaurantOrStore: txRow.restaurant_or_store,
    category: txRow.category,
    amount: Number(txRow.amount),
    feeAmount: Number(txRow.fee_amount ?? 0),
    bubbleId: txRow.bubble_id ?? undefined,
    notes: txRow.notes ?? undefined,
    dataSource: txRow.data_source,
    occurredAt: txRow.occurred_at,
  };
}

export async function getNotificationsList(
  ctx: RepoContext
): Promise<AppNotification[]> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    return getDemoDb().notifications;
  }

  const { data } = await ctx.supabase
    .from("notifications")
    .select("*")
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(20);

  return (data ?? []).map((n) => ({
    id: n.id,
    userId: n.user_id,
    type: n.type,
    title: n.title,
    body: n.body,
    actionUrl: n.action_url ?? undefined,
    isRead: Boolean(n.is_read),
    createdAt: n.created_at,
  }));
}

export async function markNotificationsRead(
  ctx: RepoContext,
  id?: string
): Promise<void> {
  if (ctx.mode === "demo" || !ctx.supabase || !ctx.userId) {
    const db = getDemoDb();
    if (id) {
      const target = db.notifications.find((n) => n.id === id);
      if (target) target.isRead = true;
    } else {
      db.notifications.forEach((n) => {
        n.isRead = true;
      });
    }
    return;
  }

  const query = ctx.supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", ctx.userId);

  if (id) {
    await query.eq("id", id);
  } else {
    await query.eq("is_read", false);
  }
}
