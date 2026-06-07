/**
 * Recorder.tsx
 * ------------
 * The recording UI. Wires the useRecorder hook to:
 *   - Start / Stop buttons
 *   - a live HH:MM:SS timer
 *   - the animated waveform
 *   - a red pulsing "Recording in progress" indicator
 *   - a live transcript panel that fills in as 30s chunks come back
 *
 * When recording stops, it calls onRecordingComplete(transcript, duration) so
 * the parent page can run the AI analysis pipeline.
 */

"use client";

import { useRef, useState } from "react";
import { useRecorder } from "@/hooks/useRecorder";
import RecordingTimer, { formatDuration } from "./RecordingTimer";
import WaveformVisualizer from "./WaveformVisualizer";
import type { ToastType } from "@/types";

interface RecorderProps {
  showToast: (message: string, type?: ToastType) => void;
  onRecordingComplete: (transcript: string, duration: string) => void;
}

export default function Recorder({ showToast, onRecordingComplete }: RecorderProps) {
  const [busy, setBusy] = useState(false); // true while finalizing after Stop
  const elapsedAtStopRef = useRef(0);

  const {
    isRecording,
    elapsedSeconds,
    liveTranscript,
    analyser,
    startRecording,
    stopRecording,
  } = useRecorder({
    onError: (msg) => showToast(msg, "error"),
  });

  // Keep the latest elapsed time so we can format the final duration.
  elapsedAtStopRef.current = elapsedSeconds;

  const handleStart = async () => {
    await startRecording();
    showToast("Recording started", "success");
  };

  const handleStop = async () => {
    setBusy(true);
    showToast("Recording stopped — assembling transcript", "info");
    const duration = formatDuration(elapsedAtStopRef.current);
    const transcript = await stopRecording();
    setBusy(false);

    if (!transcript || transcript.trim().length === 0) {
      showToast("No speech was transcribed. Try again.", "error");
      return;
    }
    showToast("Transcription complete", "success");
    onRecordingComplete(transcript, duration);
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      {/* Top row: status + timer */}
      <div className="flex flex-col items-center gap-4">
        {isRecording ? (
          <div className="flex items-center gap-2 rounded-full bg-red-500/10 px-4 py-1.5">
            <span className="h-2.5 w-2.5 animate-pulse-rec rounded-full bg-red-500" />
            <span className="text-sm font-medium text-red-400">
              Recording in progress
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-full bg-surface px-4 py-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-gray-600" />
            <span className="text-sm font-medium text-gray-400">
              {busy ? "Finalizing…" : "Ready to record"}
            </span>
          </div>
        )}

        <RecordingTimer seconds={elapsedSeconds} />

        {/* Waveform */}
        <div className="w-full">
          <WaveformVisualizer analyser={analyser} active={isRecording} />
        </div>

        {/* Controls */}
        <div className="flex gap-3">
          {!isRecording ? (
            <button
              onClick={handleStart}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-6 py-2.5 font-medium text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="h-3 w-3 rounded-full bg-white" />
              Start Recording
            </button>
          ) : (
            <button
              onClick={handleStop}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 font-medium text-white transition hover:bg-red-500"
            >
              <span className="h-3 w-3 rounded-sm bg-white" />
              Stop Recording
            </button>
          )}
        </div>

        <p className="max-w-md text-center text-xs text-gray-500">
          Tip: when prompted, choose to share the meeting tab and enable
          &quot;Share tab audio&quot; so the assistant captures everyone, not
          just your microphone.
        </p>
      </div>

      {/* Live transcript */}
      {(isRecording || liveTranscript) && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-400">
            Live Transcript
          </h3>
          <div className="max-h-64 overflow-y-auto whitespace-pre-line rounded-lg border border-border bg-base p-4 text-sm leading-relaxed text-gray-300">
            {liveTranscript || (
              <span className="text-gray-600">
                Listening… transcript updates every 30 seconds.
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
