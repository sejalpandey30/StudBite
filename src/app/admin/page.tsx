"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PlugZap, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardSkeleton } from "@/components/ui/Skeleton";
import { SourceBadge } from "@/components/ui/SourceBadge";
import { formatRupees } from "@/lib/utils";
import type { SwiggyMcpConnectionState } from "@/lib/swiggy-mcp/types";

interface AdminPayload {
  anonymizedSummary: {
    collegeName: string;
    activeBubblesCount: number;
    thresholdConversionPct: number;
    totalActivePoolValue: number;
    coordinatedInstamartRequests: number;
  };
  zoneDemand: {
    zoneId: string;
    zoneName: string;
    activeBubbles: number;
    studentsInterested: number;
    pooledValue: number;
  }[];
  restaurantDemand: {
    name: string;
    bubbles: number;
    students: number;
    totalPoolValue: number;
  }[];
  mealPeriodHeatmap: {
    period: string;
    hostelA: number;
    hostelB: number;
    library: number;
  }[];
  privacyNotice: string;
}

export default function AdminIntelligencePage() {
  const [adminData, setAdminData] = useState<AdminPayload | null>(null);
  const [mcpServers, setMcpServers] = useState<SwiggyMcpConnectionState[]>([]);
  const [oauthPreviewUrl, setOauthPreviewUrl] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/insights", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/swiggy/status", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([adm, mcp]) => {
      setAdminData(adm);
      setMcpServers(mcp.servers ?? []);
    });
  }, []);

  async function previewOAuthFlow() {
    const res = await fetch("/api/swiggy/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "oauth_preview" }),
    });
    const data = await res.json();
    setOauthPreviewUrl(data.authorizeUrl ?? "");
  }

  if (!adminData) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6 animate-fade-in">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-saffron-600">
            Admin &amp; Partner Intelligence
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            Anonymized Campus Demand &amp; Swiggy MCP Status
          </h1>
          <p className="text-sm text-muted">
            Zone-level demand aggregation and backend Swiggy MCP OAuth 2.1 PKCE
            integration diagnostics.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          {adminData.privacyNotice}
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
            <p className="text-xs text-muted">Active Campus Bubbles</p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-ink">
              {adminData.anonymizedSummary.activeBubblesCount}
            </p>
          </div>
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
            <p className="text-xs text-muted">Threshold Conversion</p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-emerald-700">
              {adminData.anonymizedSummary.thresholdConversionPct}%
            </p>
          </div>
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
            <p className="text-xs text-muted">Active Pooled Demand</p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-ink">
              {formatRupees(adminData.anonymizedSummary.totalActivePoolValue)}
            </p>
          </div>
          <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
            <p className="text-xs text-muted">Instamart Requests</p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold text-ink">
              {adminData.anonymizedSummary.coordinatedInstamartRequests}
            </p>
          </div>
        </div>

        {/* Campus Demand Heatmap by Meal Period */}
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-ink">
            Campus Demand Heatmap by Meal Period &amp; Zone
          </h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={adminData.mealPeriodHeatmap}
                margin={{ top: 8, right: 8, left: -16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="hostelA"
                  name="Hostel Zone A"
                  fill="#EA580C"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="hostelB"
                  name="Hostel Zone B"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="library"
                  name="Academic Library"
                  fill="#0284C7"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Swiggy MCP Adapter Status */}
        <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <PlugZap className="h-4 w-4 text-saffron-500" />
                Swiggy MCP Backend Adapter Status
              </h2>
              <p className="text-xs text-muted">
                Streamable HTTP + OAuth 2.1 PKCE. Frontend never calls MCP
                directly.
              </p>
            </div>
            <button
              type="button"
              onClick={previewOAuthFlow}
              className="min-h-[40px] rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800"
            >
              Generate PKCE OAuth URL Preview
            </button>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {mcpServers.map((s) => (
              <div
                key={s.server}
                className="rounded-2xl border border-stone-200 bg-canvas p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink">{s.server}</p>
                  <SourceBadge source={s.mode} />
                </div>
                <p className="mt-1 truncate font-mono text-[11px] text-muted">
                  {s.endpointUrl}
                </p>
                <p className="mt-2 text-xs text-stone-700">{s.note}</p>
              </div>
            ))}
          </div>

          {oauthPreviewUrl && (
            <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-3">
              <p className="text-[11px] font-semibold text-stone-700">
                Generated OAuth 2.1 PKCE Authorization URL (S256):
              </p>
              <p className="mt-1 break-all font-mono text-[11px] text-stone-600">
                {oauthPreviewUrl}
              </p>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
