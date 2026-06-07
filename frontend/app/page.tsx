/**
 * page.tsx
 * --------
 * The single-page app shell that ties everything together:
 *   - left Sidebar (history + search)
 *   - header with the Record / Upload mode toggle
 *   - main content area showing either the Recorder/UploadZone or the analysis
 *
 * It also owns the end-to-end pipeline: when a transcript is ready (from
 * recording OR upload) it calls /api/analyze, shows skeleton loaders while it
 * waits, then renders the results AND saves the meeting to MongoDB.
 */

"use client";

import { useState } from "react";
import Sidebar from "@/components/Sidebar/Sidebar";
import Recorder from "@/components/Recorder/Recorder";
import UploadZone from "@/components/Upload/UploadZone";
import AnalysisPanel from "@/components/Analysis/AnalysisPanel";
import ToastContainer from "@/components/shared/Toast";
import { useToast } from "@/hooks/useToast";
import { useMeetings } from "@/hooks/useMeetings";
import { analyzeTranscript } from "@/lib/api";
import type { Analysis, Meeting, Mode } from "@/types";

export default function Home() {
  const { toasts, showToast, dismissToast } = useToast();
  const { meetings, loading, addMeeting, removeMeeting } = useMeetings();

  const [mode, setMode] = useState<Mode>("record");

  // The currently-displayed meeting state.
  const [transcript, setTranscript] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [title, setTitle] = useState("New Meeting");
  const [duration, setDuration] = useState("00:00");
  const [analyzing, setAnalyzing] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Reset the main view back to a fresh recording/upload state.
  const startNew = () => {
    setTranscript("");
    setAnalysis(null);
    setTitle("New Meeting");
    setDuration("00:00");
    setAnalyzing(false);
    setActiveId(null);
  };

  // Shared pipeline for both recording and upload flows.
  const runAnalysis = async (newTranscript: string, newDuration: string) => {
    setTranscript(newTranscript);
    setDuration(newDuration);
    setAnalysis(null);
    setActiveId(null);
    setAnalyzing(true);

    try {
      const result = await analyzeTranscript(newTranscript);

      // Derive a title from the first sentence of the summary.
      const derivedTitle =
        result.summary.split(/[.\n]/)[0]?.trim().slice(0, 80) || "Untitled Meeting";

      setAnalysis(result);
      setTitle(derivedTitle);
      setAnalyzing(false);
      showToast("Analysis complete", "success");

      // Persist to MongoDB and select the saved record.
      try {
        const saved = await addMeeting({
          title: derivedTitle,
          date: new Date().toISOString(),
          duration: newDuration,
          transcript: newTranscript,
          ...result,
        });
        setActiveId(saved._id);
      } catch (saveErr) {
        const msg = saveErr instanceof Error ? saveErr.message : "Could not save meeting.";
        showToast(msg, "error");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Analysis failed.";
      showToast(msg, "error");
      setAnalyzing(false);
    }
  };

  // Load a past meeting into the main view.
  const selectMeeting = (m: Meeting) => {
    setActiveId(m._id);
    setTranscript(m.transcript);
    setTitle(m.title);
    setDuration(m.duration);
    setAnalyzing(false);
    setAnalysis({
      summary: m.summary,
      actionItems: m.actionItems,
      keyDecisions: m.keyDecisions,
      followUpEmail: m.followUpEmail,
      sentiment: m.sentiment,
      talkTime: m.talkTime,
      tags: m.tags,
    });
  };

  const handleDelete = async (id: string) => {
    try {
      await removeMeeting(id);
      showToast("Meeting deleted", "success");
      if (activeId === id) startNew();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Delete failed.";
      showToast(msg, "error");
    }
  };

  const showAnalysisView = analyzing || analysis !== null;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        meetings={meetings}
        loading={loading}
        activeId={activeId}
        onSelect={selectMeeting}
        onDelete={handleDelete}
        onNew={startNew}
      />

      {/* Main column */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border bg-surface px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold text-white">AI Meeting Assistant</h1>
            <p className="text-xs text-gray-500">
              Record or upload a meeting, get an instant AI breakdown.
            </p>
          </div>

          {/* Record / Upload toggle */}
          <div className="flex rounded-lg border border-border bg-base p-1">
            <button
              onClick={() => {
                setMode("record");
                startNew();
              }}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
                mode === "record"
                  ? "bg-accent text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Record
            </button>
            <button
              onClick={() => {
                setMode("upload");
                startNew();
              }}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${
                mode === "upload"
                  ? "bg-accent text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Upload
            </button>
          </div>
        </header>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-5xl space-y-6">
            {/* Input zone (only when not viewing a saved/just-finished meeting) */}
            {!showAnalysisView && (
              <>
                {mode === "record" ? (
                  <Recorder showToast={showToast} onRecordingComplete={runAnalysis} />
                ) : (
                  <UploadZone showToast={showToast} onTranscribed={runAnalysis} />
                )}

                <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
                  <p className="text-sm text-gray-500">
                    {mode === "record"
                      ? "Start recording above. Your transcript appears live, and the full AI analysis runs automatically when you stop."
                      : "Upload an audio file above to transcribe and analyze it."}
                  </p>
                </div>
              </>
            )}

            {/* Analysis / results */}
            {showAnalysisView && (
              <>
                <button
                  onClick={startNew}
                  className="inline-flex items-center gap-1.5 text-sm text-gray-400 transition hover:text-white"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                  New meeting
                </button>

                <AnalysisPanel
                  analysis={analysis}
                  transcript={transcript}
                  title={title}
                  duration={duration}
                  loading={analyzing}
                  showToast={showToast}
                />
              </>
            )}
          </div>
        </div>
      </main>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
