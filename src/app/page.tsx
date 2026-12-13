import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Flame,
  PieChart,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-saffron-500 text-white shadow-sm">
              <Flame className="h-5 w-5" />
            </span>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight sm:text-xl">
                StudBite
              </span>
              <span className="hidden rounded-full bg-saffron-50 px-2.5 py-0.5 text-xs font-semibold text-saffron-600 md:inline-block">
                Eat Together. Save Together.
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 sm:px-4 sm:text-sm"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-saffron-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-saffron-600 sm:px-4 sm:text-sm"
            >
              Launch Demo <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
        <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              College-Verified Network · AI + Swiggy MCP Ready
            </div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-ink sm:text-5xl sm:leading-[1.1]">
              The intelligent food &amp; grocery network for college campuses.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Pool demand with hostel mates ordering from the same restaurant,
              discover budget-accurate meals with transparent fees, coordinate
              Instamart groceries separately from food carts, and see where
              every rupee goes.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/mealmatch"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-saffron-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-saffron-600"
              >
                Try ₹150 MealMatch Journey <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-stone-50"
              >
                Verify College Identity
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: "Campus Demand", icon: Users },
                { label: "AI MealMatch", icon: Sparkles },
                { label: "Smart Pantry", icon: ShoppingBag },
                { label: "MoneyMap", icon: PieChart },
              ].map((pill) => {
                const Icon = pill.icon;
                return (
                  <div
                    key={pill.label}
                    className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-semibold text-stone-700 shadow-card"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-saffron-500" />
                    <span className="truncate">{pill.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            {/* Hero Visual */}
            <div className="relative aspect-[16/9] overflow-hidden rounded-3xl border border-stone-200 bg-stone-100 shadow-elevated">
              <Image
                src="/images/hero-campus-dining.jpg"
                alt="Students sharing biryani bowls and thali meals in a sunlit hostel common room"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2 text-white">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                    Hostel Zone A · Live Pool
                  </span>
                  <p className="mt-1.5 text-lg font-bold leading-tight sm:text-xl">
                    Dinner at 8:30 PM — Deccan Biryani House
                  </p>
                </div>
                <span className="rounded-xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-ink tabular-nums">
                  3 students · ₹490
                </span>
              </div>
            </div>

            {/* Live Bubble Spec Card */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Individual Checkout Protection
                </span>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                  Prototype Data
                </span>
              </div>

              <ul className="mt-3.5 grid gap-2 text-xs text-stone-600 sm:grid-cols-3">
                <li className="flex items-start gap-2 rounded-xl bg-canvas p-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Each student keeps their own items &amp; pay</span>
                </li>
                <li className="flex items-start gap-2 rounded-xl bg-canvas p-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Food &amp; Instamart carts stay separate</span>
                </li>
                <li className="flex items-start gap-2 rounded-xl bg-canvas p-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Verified vs. estimated savings split</span>
                </li>
              </ul>

              <Link
                href="/campus"
                className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
              >
                Explore Live Campus Network <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Visual Showcase */}
        <section className="mt-14 grid gap-4 md:grid-cols-3">
          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card">
            <div className="relative aspect-[16/10] bg-stone-100">
              <Image
                src="/images/dish-veg-thali.jpg"
                alt="Student Veg Deluxe Thali"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-saffron-600">
                <Sparkles className="h-4 w-4" /> MealMatch Engine
              </div>
              <h2 className="mt-1.5 text-base font-bold text-ink">
                Transparent Fee-Inclusive Discovery
              </h2>
              <p className="mt-1 text-sm text-muted">
                Calculates food, delivery, platform &amp; packaging fees before
                scoring Value-for-Money.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card">
            <div className="relative aspect-[16/10] bg-stone-100">
              <Image
                src="/images/grocery-dairy-eggs.jpg"
                alt="Shared Hostel Pantry Milk and Eggs"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                <ShoppingBag className="h-4 w-4" /> Smart Hostel Pantry
              </div>
              <h2 className="mt-1.5 text-base font-bold text-ink">
                Roommate Pantry + Instamart Windows
              </h2>
              <p className="mt-1 text-sm text-muted">
                Monitors milk, eggs &amp; bread stock and compares cooking vs.
                ordering costs.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card">
            <div className="relative aspect-[16/10] bg-stone-100">
              <Image
                src="/images/dish-paneer-bowl.jpg"
                alt="Smoky Paneer Rice Bowl"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-saffron-600">
                <Bot className="h-4 w-4" /> MoneyMap + Gemini AI
              </div>
              <h2 className="mt-1.5 text-base font-bold text-ink">
                Spend Intelligence &amp; Campus AI
              </h2>
              <p className="mt-1 text-sm text-muted">
                Breaks down Solo vs. Group spend, budget alerts, and grounded
                recommendations.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
