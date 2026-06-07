/**
 * SentimentCard.tsx
 * -----------------
 * Shows the overall meeting tone as a colored badge plus an explanation.
 */

"use client";

import type { Sentiment } from "@/types";

interface SentimentCardProps {
  sentiment: Sentiment;
}

function badgeClasses(label: string): string {
  switch (label) {
    case "Positive":
      return "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30";
    case "Tense":
      return "bg-red-500/15 text-red-400 ring-red-500/30";
    case "Mixed":
      return "bg-amber-500/15 text-amber-400 ring-amber-500/30";
    default:
      return "bg-gray-500/15 text-gray-300 ring-gray-500/30";
  }
}

export default function SentimentCard({ sentiment }: SentimentCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 transition hover:border-accent/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="text-accent">🎭</span> Sentiment
        </h3>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${badgeClasses(
            sentiment.label
          )}`}
        >
          {sentiment.label}
        </span>
      </div>
      <p className="text-sm leading-relaxed text-gray-300">{sentiment.explanation}</p>
    </section>
  );
}
