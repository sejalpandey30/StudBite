import { cn } from "@/lib/utils";

export function SkeletonBox({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-2xl bg-stone-200/70",
        className
      )}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-stone-200 bg-white p-6">
        <SkeletonBox className="h-4 w-32" />
        <SkeletonBox className="mt-3 h-8 w-72 max-w-full" />
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBox key={i} className="h-24" />
          ))}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <SkeletonBox className="h-40" />
          <SkeletonBox className="h-40" />
        </div>
        <div className="space-y-3 lg:col-span-5">
          <SkeletonBox className="h-32" />
          <SkeletonBox className="h-32" />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-3xl border border-stone-200 bg-white p-5"
        >
          <SkeletonBox className="h-36 w-full" />
          <SkeletonBox className="mt-4 h-5 w-2/3" />
          <SkeletonBox className="mt-2 h-4 w-1/2" />
          <SkeletonBox className="mt-4 h-16 w-full" />
        </div>
      ))}
    </div>
  );
}
