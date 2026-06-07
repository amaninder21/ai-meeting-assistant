/**
 * SkeletonLoader.tsx
 * ------------------
 * Animated placeholder shown while the AI analysis is processing. We render a
 * shimmering card so the user never sees a blank screen.
 */

"use client";

// A single shimmering line.
function Line({ width = "100%" }: { width?: string }) {
  return (
    <div
      className="relative h-3 overflow-hidden rounded bg-cardHover"
      style={{ width }}
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </div>
  );
}

// One skeleton card (matches the look of a real analysis card).
export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <Line width="40%" />
      </div>
      <div className="space-y-3">
        <Line width="100%" />
        <Line width="92%" />
        <Line width="96%" />
        <Line width="70%" />
      </div>
    </div>
  );
}

// A grid of skeleton cards used by the AnalysisPanel while loading.
export default function SkeletonLoader({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
