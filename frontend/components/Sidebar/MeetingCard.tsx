/**
 * MeetingCard.tsx
 * ---------------
 * A single past-meeting entry in the sidebar. Shows title, date, duration, a
 * sentiment badge, and tag pills. Includes a delete button.
 */

"use client";

import type { Meeting } from "@/types";

interface MeetingCardProps {
  meeting: Meeting;
  active: boolean;
  onSelect: (meeting: Meeting) => void;
  onDelete: (id: string) => void;
}

// Color the sentiment badge by label.
function sentimentClasses(label: string): string {
  switch (label) {
    case "Positive":
      return "bg-emerald-500/15 text-emerald-400";
    case "Tense":
      return "bg-red-500/15 text-red-400";
    case "Mixed":
      return "bg-amber-500/15 text-amber-400";
    default:
      return "bg-gray-500/15 text-gray-300"; // Neutral / unknown
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function MeetingCard({
  meeting,
  active,
  onSelect,
  onDelete,
}: MeetingCardProps) {
  return (
    <div
      onClick={() => onSelect(meeting)}
      className={`group cursor-pointer rounded-lg border p-3 transition ${
        active
          ? "border-accent bg-accent/10"
          : "border-border bg-card hover:border-accent/50 hover:bg-cardHover"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="line-clamp-2 text-sm font-semibold text-gray-100">
          {meeting.title}
        </h4>
        <button
          onClick={(e) => {
            e.stopPropagation(); // don't trigger onSelect
            onDelete(meeting._id);
          }}
          className="shrink-0 text-gray-600 opacity-0 transition hover:text-red-400 group-hover:opacity-100"
          aria-label="Delete meeting"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          </svg>
        </button>
      </div>

      <div className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
        <span>{formatDate(meeting.date)}</span>
        <span>·</span>
        <span>{meeting.duration}</span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {meeting.sentiment?.label && (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${sentimentClasses(
              meeting.sentiment.label
            )}`}
          >
            {meeting.sentiment.label}
          </span>
        )}
        {meeting.tags?.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-surface px-2 py-0.5 text-[10px] text-gray-400"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
