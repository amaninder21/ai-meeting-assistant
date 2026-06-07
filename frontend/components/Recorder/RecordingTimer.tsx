/**
 * RecordingTimer.tsx
 * ------------------
 * Displays elapsed recording time as HH:MM:SS, given the elapsed seconds.
 */

"use client";

function format(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export default function RecordingTimer({ seconds }: { seconds: number }) {
  return (
    <span className="font-mono text-3xl font-semibold tabular-nums tracking-wider text-white">
      {format(seconds)}
    </span>
  );
}

// Exported helper so other components can format durations the same way
// (returns MM:SS when under an hour, matching the schema's "32:14" example).
export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
