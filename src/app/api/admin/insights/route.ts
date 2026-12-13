import { NextResponse } from "next/server";
import {
  getActiveBubbles,
  getCatalogData,
  getPantryAndGroceryData,
  getRepoContext,
  getStudentWorkspaceData,
} from "@/lib/data/repository";

export async function GET() {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ profile, college, zones }, bubbles, { restaurants }, { groceryRequests }] =
    await Promise.all([
      getStudentWorkspaceData(ctx),
      getActiveBubbles(ctx),
      getCatalogData(ctx),
      getPantryAndGroceryData(ctx),
    ]);

  if (ctx.mode === "live" && profile.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Admin role required for campus analytics." },
      { status: 403 }
    );
  }

  const zoneDemand = zones.map((z) => {
    const zoneBubbles = bubbles.filter((b) => b.campusZoneId === z.id);
    const studentsInterested = zoneBubbles.reduce(
      (sum, b) => sum + b.currentMembers,
      0
    );
    const pooledValue = zoneBubbles.reduce(
      (sum, b) => sum + b.totalFoodValue,
      0
    );
    return {
      zoneId: z.id,
      zoneName: z.name,
      activeBubbles: zoneBubbles.length,
      studentsInterested,
      pooledValue,
    };
  });

  const restaurantDemand = restaurants.map((r) => {
    const restBubbles = bubbles.filter((b) => b.restaurantId === r.id);
    return {
      name: r.name,
      bubbles: restBubbles.length,
      students: restBubbles.reduce((sum, b) => sum + b.currentMembers, 0),
      totalPoolValue: restBubbles.reduce((sum, b) => sum + b.totalFoodValue, 0),
    };
  });

  const mealPeriodHeatmap = [
    { period: "Breakfast", hostelA: 12, hostelB: 8, library: 15 },
    { period: "Lunch", hostelA: 26, hostelB: 22, library: 34 },
    { period: "Snacks", hostelA: 18, hostelB: 15, library: 28 },
    { period: "Dinner", hostelA: 48, hostelB: 39, library: 21 },
    { period: "Late Night", hostelA: 31, hostelB: 24, library: 19 },
  ];

  const thresholdMetCount = bubbles.filter(
    (b) => b.currentMembers >= b.minThreshold
  ).length;

  return NextResponse.json({
    anonymizedSummary: {
      collegeName: college.name,
      activeBubblesCount: bubbles.length,
      thresholdConversionPct:
        bubbles.length > 0
          ? Math.round((thresholdMetCount / bubbles.length) * 100)
          : 0,
      totalActivePoolValue: bubbles.reduce((sum, b) => sum + b.totalFoodValue, 0),
      coordinatedInstamartRequests: groceryRequests.length,
    },
    zoneDemand,
    restaurantDemand,
    mealPeriodHeatmap,
    privacyNotice:
      "All metrics are anonymized and aggregated at campus-zone level. Individual student financial records are never exposed.",
  });
}
