/**
 * UploadZone.tsx
 * --------------
 * Drag-and-drop / browse upload for an existing audio file. Validates type and
 * size (<= 25MB, the Whisper limit), shows an upload progress bar, then runs
 * the full transcription. On success it calls onTranscribed(transcript).
 */

"use client";

import { useRef, useState } from "react";
import { transcribeFull } from "@/lib/api";
import type { ToastType } from "@/types";

interface UploadZoneProps {
  showToast: (message: string, type?: ToastType) => void;
  // duration is unknown for uploads, so we report "—".
  onTranscribed: (transcript: string, duration: string) => void;
}

const ACCEPTED = [".mp3", ".mp4", ".wav", ".webm", ".m4a"];
const MAX_BYTES = 25 * 1024 * 1024; // 25MB

export default function UploadZone({ showToast, onTranscribed }: UploadZoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState<number | null>(null); // null = idle
  const [working, setWorking] = useState(false);
  const [fileName, setFileName] = useState<string>("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const validate = (file: File): string | null => {
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (!ACCEPTED.includes(ext)) {
      return `Unsupported type. Allowed: ${ACCEPTED.join(", ")}`;
    }
    if (file.size > MAX_BYTES) {
      return "File is larger than 25MB (Whisper's limit).";
    }
    return null;
  };

  const handleFile = async (file: File) => {
    const error = validate(file);
    if (error) {
      showToast(error, "error");
      return;
    }

    setFileName(file.name);
    setWorking(true);
    setProgress(0);

    try {
      const result = await transcribeFull(file, (p) => setProgress(p));
      setProgress(100);

      // Build a labeled transcript (with speaker hints) when segments exist.
      const transcript =
        result.segments && result.segments.length > 0
          ? result.segments.map((s) => `${s.speaker}: ${s.text}`).join("\n")
          : result.text;

      if (!transcript || transcript.trim().length === 0) {
        showToast("No speech detected in the file.", "error");
        return;
      }
      showToast("Transcription complete", "success");
      onTranscribed(transcript, "—");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed.";
      showToast(msg, "error");
    } finally {
      setWorking(false);
      // Brief delay so the user sees 100% before it disappears.
      window.setTimeout(() => setProgress(null), 800);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition ${
          dragOver
            ? "border-accent bg-accent/5"
            : "border-border bg-base hover:border-accent/60"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = ""; // allow re-selecting the same file
          }}
        />

        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>

        <p className="mt-4 text-base font-medium text-gray-200">
          {working ? "Uploading & transcribing…" : "Drop an audio file here, or click to browse"}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          {ACCEPTED.join(", ")} · max 25MB
        </p>
        {fileName && (
          <p className="mt-3 text-sm text-accent">{fileName}</p>
        )}
      </div>

      {/* Progress bar */}
      {progress !== null && (
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs text-gray-400">
            <span>{working ? "Processing" : "Done"}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-accent transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
