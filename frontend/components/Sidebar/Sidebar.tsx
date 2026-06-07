/**
 * Sidebar.tsx
 * -----------
 * Left sidebar with a search bar and the scrollable list of past meetings.
 * Filtering by title or tag is done client-side.
 */

"use client";

import { useMemo, useState } from "react";
import MeetingCard from "./MeetingCard";
import type { Meeting } from "@/types";

interface SidebarProps {
  meetings: Meeting[];
  loading: boolean;
  activeId: string | null;
  onSelect: (meeting: Meeting) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

export default function Sidebar({
  meetings,
  loading,
  activeId,
  onSelect,
  onDelete,
  onNew,
}: SidebarProps) {
  const [query, setQuery] = useState("");

  // Filter by title OR any tag, case-insensitive.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return meetings;
    return meetings.filter((m) => {
      const inTitle = m.title.toLowerCase().includes(q);
      const inTags = (m.tags || []).some((t) => t.toLowerCase().includes(q));
      return inTitle || inTags;
    });
  }, [meetings, query]);

  return (
    <aside className="flex h-screen w-72 shrink-0 flex-col border-r border-border bg-surface">
      {/* Brand */}
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-white">Meeting Assistant</span>
      </div>

      {/* New meeting button */}
      <div className="px-3">
        <button
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition hover:bg-accent-hover"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Meeting
        </button>
      </div>

      {/* Search */}
      <div className="px-3 py-3">
        <div className="relative">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
            width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or tag…"
            className="w-full rounded-lg border border-border bg-base py-2 pl-9 pr-3 text-sm text-gray-200 placeholder:text-gray-600 focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Meeting list */}
      <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-4">
        <p className="px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
          History
        </p>

        {loading ? (
          <p className="px-1 text-sm text-gray-500">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="px-1 text-sm text-gray-600">
            {meetings.length === 0
              ? "No meetings yet. Record or upload one to get started."
              : "No meetings match your search."}
          </p>
        ) : (
          filtered.map((m) => (
            <MeetingCard
              key={m._id}
              meeting={m}
              active={m._id === activeId}
              onSelect={onSelect}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </aside>
  );
}
