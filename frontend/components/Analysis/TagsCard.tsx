/**
 * TagsCard.tsx
 * ------------
 * Displays extracted key topics as pill badges.
 */

"use client";

interface TagsCardProps {
  tags: string[];
}

export default function TagsCard({ tags }: TagsCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 transition hover:border-accent/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <span className="text-accent">🏷️</span> Key Topics
        </h3>
      </div>

      {tags.length === 0 ? (
        <p className="text-sm text-gray-500">No topics extracted.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-indigo-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
