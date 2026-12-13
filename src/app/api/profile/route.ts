import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getRepoContext,
  getStudentWorkspaceData,
  updateStudentProfile,
} from "@/lib/data/repository";

const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  collegeEmail: z.string().email().optional(),
  campusZoneId: z.string().optional(),
  dietaryPreferences: z
    .array(z.enum(["veg", "non_veg", "vegan", "jain", "egg"]))
    .optional(),
  tasteTags: z.array(z.string()).optional(),
  defaultHungerLevel: z.enum(["low", "medium", "high"]).optional(),
  dailyLimit: z.number().positive().optional(),
  weeklyLimit: z.number().positive().optional(),
  monthlyLimit: z.number().positive().optional(),
});

export async function GET() {
  const ctx = await getRepoContext();
  if (ctx.mode === "live" && !ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const workspace = await getStudentWorkspaceData(ctx);
  return NextResponse.json({ ...workspace, mode: ctx.mode });
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await getRepoContext();
    if (ctx.mode === "live" && !ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = updateProfileSchema.parse(body);
    const updated = await updateStudentProfile(ctx, parsed);
    return NextResponse.json({ ok: true, ...updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid profile update" },
      { status: 400 }
    );
  }
}
