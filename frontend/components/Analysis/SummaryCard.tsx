/**
 * SummaryCard.tsx
 * ---------------
 * Displays the meeting summary with a copy button.
 */

"use client";

import CopyButton from "../shared/CopyButton";
import type { ToastType } from "@/types";

interface SummaryCardProps {
  summary: string;
  showToast: (message: string, type?: ToastType) => void;
}

export default function SummaryCard({ summary, showToast }: SummaryCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 transition hover:border-accent/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="text-accent">📝</span> Meeting Summary
        </h3>
        <CopyButton text={summary} onCopied={() => showToast("Summary copied", "success")} />
      </div>
      <p className="text-sm leading-relaxed text-gray-300">{summary}</p>
    </section>
  );
}
