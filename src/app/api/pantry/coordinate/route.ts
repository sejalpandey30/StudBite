import { NextResponse } from "next/server";
import {
  getActiveBubbles,
  getPantryAndGroceryData,
  getRepoContext,
  getStudentWorkspaceData,
} from "@/lib/data/repository";
import { buildCoordinatedDemandOpportunity } from "@/lib/matching/pantry-coordinator";

export async function GET() {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ profile, zones }, bubbles, { pantry, groceryRequests }] =
    await Promise.all([
      getStudentWorkspaceData(ctx),
      getActiveBubbles(ctx),
      getPantryAndGroceryData(ctx),
    ]);

  const opportunity = buildCoordinatedDemandOpportunity({
    collegeId: profile.collegeId,
    campusZoneId: profile.campusZoneId,
    zones,
    bubbles,
    groceryRequests,
    pantryItems: pantry.items,
  });

  return NextResponse.json({ opportunity });
}
