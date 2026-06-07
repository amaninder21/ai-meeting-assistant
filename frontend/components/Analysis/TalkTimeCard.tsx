/**
 * TalkTimeCard.tsx
 * ----------------
 * Visualizes estimated talk-time distribution per speaker as styled bars
 * (no chart library — just Tailwind divs).
 */

"use client";

import type { TalkTime } from "@/types";

interface TalkTimeCardProps {
  talkTime: TalkTime[];
}

// A rotating palette so each speaker bar has a distinct color.
const COLORS = ["bg-indigo-500", "bg-violet-500", "bg-sky-500", "bg-emerald-500", "bg-amber-500"];

export default function TalkTimeCard({ talkTime }: TalkTimeCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 transition hover:border-accent/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="text-accent">📊</span> Talk Time
        </h3>
      </div>

      {talkTime.length === 0 ? (
        <p className="text-sm text-gray-500">No speaker data available.</p>
      ) : (
        <div className="space-y-3">
          {talkTime.map((t, i) => (
            <div key={i}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-gray-300">{t.speaker}</span>
                <span className="text-gray-400">{Math.round(t.percentage)}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-base">
                <div
                  className={`h-full rounded-full ${COLORS[i % COLORS.length]} transition-all duration-500`}
                  style={{ width: `${Math.min(100, Math.max(0, t.percentage))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
