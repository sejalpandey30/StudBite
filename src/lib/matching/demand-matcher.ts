import type {
  BubbleMatchRecommendation,
  CampusZone,
  DemandBubble,
  MealPeriod,
} from "@/types";

export interface DemandMatchIntent {
  collegeId: string;
  campusZoneId: string;
  restaurantId?: string;
  mealPeriod?: MealPeriod;
  budget?: number;
}

export function isBubbleActive(bubble: DemandBubble, now = new Date()): boolean {
  if (bubble.status === "expired" || bubble.status === "completed") return false;
  return new Date(bubble.expiresAt).getTime() > now.getTime();
}

export function getZoneCompatibility(
  bubbleZoneId: string,
  userZoneId: string,
  zones: CampusZone[]
): "exact" | "adjacent" | "campus" {
  if (bubbleZoneId === userZoneId) return "exact";
  const userZone = zones.find((z) => z.id === userZoneId);
  if (userZone && userZone.adjacentZoneIds.includes(bubbleZoneId)) {
    return "adjacent";
  }
  return "campus";
}

export function matchDemandBubbles(params: {
  intent: DemandMatchIntent;
  bubbles: DemandBubble[];
  zones: CampusZone[];
  now?: Date;
}): BubbleMatchRecommendation[] {
  const { intent, bubbles, zones, now = new Date() } = params;
  const recommendations: BubbleMatchRecommendation[] = [];

  for (const bubble of bubbles) {
    // Hard gate: same college & unexpired
    if (bubble.collegeId !== intent.collegeId) continue;
    if (!isBubbleActive(bubble, now)) continue;

    let score = 0;
    const reasons: string[] = [];

    if (intent.restaurantId) {
      if (bubble.restaurantId === intent.restaurantId) {
        score += 45;
        reasons.push(`Same restaurant (${bubble.restaurantName})`);
      } else {
        score += 5;
      }
    } else {
      score += 20;
    }

    const zoneCompatibility = getZoneCompatibility(
      bubble.campusZoneId,
      intent.campusZoneId,
      zones
    );
    if (zoneCompatibility === "exact") {
      score += 25;
      reasons.push(`Same hostel/campus zone (${bubble.campusZoneName})`);
    } else if (zoneCompatibility === "adjacent") {
      score += 16;
      reasons.push(`Adjacent pickup zone (${bubble.campusZoneName})`);
    } else {
      score += 8;
      reasons.push(`Same college campus`);
    }

    if (!intent.mealPeriod || bubble.mealPeriod === intent.mealPeriod) {
      score += 15;
      reasons.push(`Compatible ${bubble.mealPeriod.replace("_", " ")} window`);
    }

    const minutesLeft = Math.max(
      0,
      Math.round((new Date(bubble.expiresAt).getTime() - now.getTime()) / 60000)
    );
    if (minutesLeft >= 3) {
      score += 10;
      reasons.push(`${minutesLeft} min left to join`);
    }

    if (bubble.currentMembers < bubble.targetMembers) {
      score += 5;
      reasons.push(
        `${bubble.currentMembers}/${bubble.targetMembers} students interested`
      );
    }

    recommendations.push({
      bubble,
      matchScore: Math.min(100, score),
      reasons,
      zoneCompatibility,
    });
  }

  return recommendations.sort((a, b) => b.matchScore - a.matchScore);
}
