/**
 * DecisionsCard.tsx
 * -----------------
 * Bulleted list of key decisions made during the meeting.
 */

"use client";

import CopyButton from "../shared/CopyButton";
import type { ToastType } from "@/types";

interface DecisionsCardProps {
  decisions: string[];
  showToast: (message: string, type?: ToastType) => void;
}

export default function DecisionsCard({ decisions, showToast }: DecisionsCardProps) {
  const asText = decisions.map((d) => `• ${d}`).join("\n");

  return (
    <section className="rounded-xl border border-border bg-card p-5 transition hover:border-accent/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="text-accent">⚖️</span> Key Decisions
        </h3>
        <CopyButton text={asText} onCopied={() => showToast("Decisions copied", "success")} />
      </div>

      {decisions.length === 0 ? (
        <p className="text-sm text-gray-500">No decisions identified.</p>
      ) : (
        <ul className="space-y-2">
          {decisions.map((d, i) => (
            <li key={i} className="flex gap-2 text-sm text-gray-300">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>{d}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
