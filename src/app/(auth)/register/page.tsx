"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Flame, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import type { CampusZone, DietaryPreference, HungerLevel } from "@/types";

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [zones, setZones] = useState<CampusZone[]>([]);
  const [fullName, setFullName] = useState("Aarav Sharma");
  const [collegeEmail, setCollegeEmail] = useState(
    "aarav.sharma@nitcampus.edu.in"
  );
  const [campusZoneId, setCampusZoneId] = useState("");
  const [diet, setDiet] = useState<DietaryPreference>("veg");
  const [hunger, setHunger] = useState<HungerLevel>("high");
  const [dailyLimit, setDailyLimit] = useState(220);
  const [monthlyLimit, setMonthlyLimit] = useState(5500);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.zones) setZones(d.zones);
        if (d.profile) {
          setFullName(d.profile.fullName);
          setCollegeEmail(d.profile.collegeEmail);
          setCampusZoneId(d.profile.campusZoneId);
          setDiet(d.profile.dietaryPreferences?.[0] ?? "veg");
          setHunger(d.profile.defaultHungerLevel ?? "high");
        }
        if (d.budget) {
          setDailyLimit(d.budget.dailyLimit);
          setMonthlyLimit(d.budget.monthlyLimit);
        }
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        collegeEmail,
        campusZoneId,
        dietaryPreferences: [diet],
        defaultHungerLevel: hunger,
        dailyLimit: Number(dailyLimit),
        monthlyLimit: Number(monthlyLimit),
      }),
    });
    showToast("Profile, hostel zone & budget updated");
    router.push("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-elevated sm:p-7">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-500 text-white">
              <Flame className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold text-ink">StudBite Identity</span>
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Campus Verified
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold text-ink">
          Student Profile &amp; Hostel Zone
        </h1>
        <p className="mt-1 text-sm text-muted">
          Shared across Campus Network, MealMatch, Smart Pantry &amp; MoneyMap.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-stone-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-stone-700">
                College Email
              </label>
              <input
                type="email"
                required
                value={collegeEmail}
                onChange={(e) => setCollegeEmail(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-700">
              Hostel / Campus Delivery Zone
            </label>
            <select
              value={campusZoneId}
              onChange={(e) => setCampusZoneId(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} — Pickup: {z.pickupNote}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-stone-700">
                Dietary Preference
              </label>
              <select
                value={diet}
                onChange={(e) => setDiet(e.target.value as DietaryPreference)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="egg">Eggetarian</option>
                <option value="vegan">Vegan</option>
                <option value="jain">Jain</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-stone-700">
                Typical Hunger Level
              </label>
              <select
                value={hunger}
                onChange={(e) => setHunger(e.target.value as HungerLevel)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm"
              >
                <option value="low">Light</option>
                <option value="medium">Moderate</option>
                <option value="high">High (Full Meal)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-stone-700">
                Daily Food Budget (₹)
              </label>
              <input
                type="number"
                value={dailyLimit}
                onChange={(e) => setDailyLimit(Number(e.target.value))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-stone-700">
                Monthly Food Budget (₹)
              </label>
              <input
                type="number"
                value={monthlyLimit}
                onChange={(e) => setMonthlyLimit(Number(e.target.value))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-stone-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] w-full rounded-xl bg-saffron-500 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-saffron-600"
          >
            {saving ? "Saving..." : "Save & Enter Campus Feed"}
          </button>
        </form>
      </div>
    </div>
  );
}
