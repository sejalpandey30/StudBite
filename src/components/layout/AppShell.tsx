"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Bot,
  Flame,
  Home,
  LayoutDashboard,
  Menu,
  PieChart,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useRealtimeTable } from "@/lib/hooks/useRealtimeTable";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home Feed", mobileLabel: "Home", icon: Home },
  {
    href: "/campus",
    label: "Campus Network",
    mobileLabel: "Bubbles",
    icon: Users,
  },
  {
    href: "/mealmatch",
    label: "MealMatch",
    mobileLabel: "Meals",
    icon: Sparkles,
  },
  {
    href: "/pantry",
    label: "Smart Pantry",
    mobileLabel: "Pantry",
    icon: ShoppingBag,
  },
  {
    href: "/moneymap",
    label: "MoneyMap",
    mobileLabel: "Money",
    icon: PieChart,
  },
  {
    href: "/assistant",
    label: "AI Assistant",
    mobileLabel: "Assistant",
    icon: Bot,
  },
  {
    href: "/admin",
    label: "Campus Intel",
    mobileLabel: "Intel",
    icon: LayoutDashboard,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modeLabel, setModeLabel] = useState<"Demo Mode" | "Live Supabase">(
    "Demo Mode"
  );

  async function refreshNotifications() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unreadCount ?? 0);
    } catch {
      // Ignore transient mount errors
    }
  }

  useEffect(() => {
    refreshNotifications();
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        if (d?.env?.mode === "live") setModeLabel("Live Supabase");
      })
      .catch(() => {});
  }, [pathname]);

  useRealtimeTable("notifications", refreshNotifications);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await refreshNotifications();
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-500 text-white shadow-sm">
                <Flame className="h-5 w-5" />
              </span>
              <div className="flex items-center">
                <span className="text-lg font-bold tracking-tight text-ink">
                  StudBite
                </span>
                <span className="ml-2 hidden rounded-full bg-saffron-50 px-2.5 py-0.5 text-[11px] font-semibold text-saffron-600 sm:inline-block">
                  CampusBite Network
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {modeLabel} · NIT Campus
            </span>

            <Link
              href="/register"
              className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 sm:inline-flex"
            >
              <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
              Profile &amp; Zone
            </Link>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Open notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition hover:bg-stone-50"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-6">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav className="sticky top-20 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                    active
                      ? "bg-saffron-500 text-white shadow-sm"
                      : "text-stone-600 hover:bg-white hover:text-ink hover:shadow-card"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}

            <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-card">
              <p className="text-[11px] font-bold uppercase tracking-wider text-saffron-600">
                Core Demo Journey
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                Test ₹150 MealMatch → Live Bubble Join → Separate Food &amp;
                Instamart Coordination → MoneyMap Update.
              </p>
              <Link
                href="/mealmatch"
                className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-stone-800"
              >
                Start ₹150 Flow
              </Link>
            </div>
          </nav>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Primary mobile navigation"
        className="pb-safe fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-stone-200 bg-white/95 px-1 pt-1.5 backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold transition",
                active
                  ? "bg-saffron-50 text-saffron-600"
                  : "text-stone-500 hover:text-ink"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Secondary Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/35 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-72 flex-col bg-white p-5 shadow-float"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-saffron-500 text-white">
                  <Flame className="h-4 w-4" />
                </span>
                <span className="font-bold text-ink">StudBite</span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold",
                      active
                        ? "bg-saffron-500 text-white"
                        : "text-stone-700 hover:bg-stone-100"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <div className="space-y-2 border-t border-stone-200 pt-4">
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-stone-200 text-xs font-semibold text-ink hover:bg-stone-50"
              >
                <UserCheck className="h-4 w-4 text-emerald-600" />
                Profile &amp; Campus Zone
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-xl bg-stone-900 text-xs font-semibold text-white hover:bg-stone-800"
              >
                Switch Account
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Notification Drawer */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-sm"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-float"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Live Campus Alerts
                </h2>
                <p className="text-xs text-muted">
                  Matching bubbles, pantry low-stock &amp; budget triggers
                </p>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-200"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close notifications"
                  onClick={() => setNotifOpen(false)}
                  className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {notifications.length === 0 ? (
                <p className="text-sm text-muted">No alerts yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "rounded-2xl border p-4 transition",
                      n.isRead
                        ? "border-stone-200 bg-stone-50/50"
                        : "border-saffron-200 bg-saffron-50/60"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{n.title}</p>
                      {!n.isRead && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-saffron-500" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600">
                      {n.body}
                    </p>
                    {n.actionUrl && (
                      <Link
                        href={n.actionUrl}
                        onClick={() => setNotifOpen(false)}
                        className="mt-2.5 inline-block text-xs font-semibold text-saffron-600 hover:underline"
                      >
                        Open matching view →
                      </Link>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
