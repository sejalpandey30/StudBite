import type { IntegrationSource } from "@/types";
import { cn } from "@/lib/utils";

export function SourceBadge({
  source,
  className,
}: {
  source: IntegrationSource | "verified" | "estimated";
  className?: string;
}) {
  const styles: Record<string, string> = {
    live_mcp: "bg-emerald-50 text-emerald-700 border-emerald-200",
    verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
    simulated_prototype: "bg-amber-50 text-amber-800 border-amber-200",
    estimated: "bg-sky-50 text-sky-700 border-sky-200",
  };

  const labels: Record<string, string> = {
    live_mcp: "Live Swiggy MCP",
    verified: "Verified Savings",
    simulated_prototype: "Prototype Data",
    estimated: "Estimated",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight",
        styles[source],
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          source === "live_mcp" || source === "verified"
            ? "bg-emerald-500"
            : source === "estimated"
              ? "bg-sky-500"
              : "bg-amber-500"
        )}
      />
      {labels[source]}
    </span>
  );
}
