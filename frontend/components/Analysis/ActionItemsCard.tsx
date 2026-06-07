/**
 * ActionItemsCard.tsx
 * -------------------
 * Lists action items with owner and (optional) deadline. Copy button copies a
 * plain-text version of the list.
 */

"use client";

import CopyButton from "../shared/CopyButton";
import type { ActionItem, ToastType } from "@/types";

interface ActionItemsCardProps {
  items: ActionItem[];
  showToast: (message: string, type?: ToastType) => void;
}

export default function ActionItemsCard({ items, showToast }: ActionItemsCardProps) {
  const asText = items
    .map(
      (it) =>
        `• ${it.task} (Owner: ${it.owner}${it.deadline ? `, Due: ${it.deadline}` : ""})`
    )
    .join("\n");

  return (
    <section className="rounded-xl border border-border bg-card p-5 transition hover:border-accent/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="text-accent">✅</span> Action Items
        </h3>
        <CopyButton text={asText} onCopied={() => showToast("Action items copied", "success")} />
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No action items identified.</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((it, i) => (
            <li key={i} className="rounded-lg bg-base p-3">
              <p className="text-sm text-gray-200">{it.task}</p>
              <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-accent">
                  {it.owner || "Unassigned"}
                </span>
                {it.deadline && (
                  <span className="rounded-full bg-surface px-2 py-0.5 text-gray-400">
                    Due: {it.deadline}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
