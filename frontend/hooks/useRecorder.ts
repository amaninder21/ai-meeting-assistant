/**
 * useRecorder.ts
 * --------------
 * The core recording engine. Responsibilities:
 *
 *   1. Capture BOTH the microphone (getUserMedia) and the system/tab audio
 *      (getDisplayMedia) and MERGE them into a single stream using the Web
 *      Audio API (AudioContext + MediaStreamAudioSourceNode + a
 *      MediaStreamAudioDestinationNode). That merged stream is what we record,
 *      so we capture you AND the other participants.
 *
 *   2. Expose an AnalyserNode so the WaveformVisualizer can draw live bars.
 *
 *   3. Record in 30-second SEGMENTS. Each segment is its own complete,
 *      independently-decodable audio/webm file (we stop and restart the
 *      MediaRecorder each interval). After each segment we POST it to the
 *      backend's /transcribe/chunk endpoint and append the returned text to a
 *      running live transcript.
 *
 *   4. Track elapsed time for the HH:MM:SS timer.
 *
 * Why segment instead of one long recording with timeslices? A single webm
 * stream only puts headers in the FIRST chunk, so later chunks are not valid
 * standalone files and Whisper can't read them. Restarting per segment gives
 * us valid files every time.
 */

import { useCallback, useRef, useState } from "react";
import { transcribeChunk } from "@/lib/api";
import type { TranscriptSegment } from "@/types";

const CHUNK_SECONDS = 30; // send a chunk every 30s
const MIME_TYPE = "audio/webm";

interface UseRecorderArgs {
  onChunkTranscribed?: (text: string) => void;
  onError?: (message: string) => void;
}

export function useRecorder({ onChunkTranscribed, onError }: UseRecorderArgs = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState("");

  // Refs for objects we must reach from inside callbacks/intervals.
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const destinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const displayStreamRef = useRef<MediaStream | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingFlagRef = useRef(false); // true while a session is active
  const timerRef = useRef<number | null>(null);
  const segmentTimeoutRef = useRef<number | null>(null);
  const transcriptRef = useRef(""); // authoritative transcript text
  const pendingResolveRef = useRef<((finalTranscript: string) => void) | null>(null);

  // ---- helpers ------------------------------------------------------------

  const appendTranscript = useCallback(
    (segments: TranscriptSegment[], plainText: string) => {
      // Prefer labeled segments ("Speaker 1: ...") so Claude can estimate talk
      // time; fall back to the plain text if no segments were returned.
      let addition = "";
      if (segments && segments.length > 0) {
        addition = segments.map((s) => `${s.speaker}: ${s.text}`).join("\n");
      } else {
        addition = plainText;
      }
      addition = addition.trim();
      if (!addition) return;

      transcriptRef.current = transcriptRef.current
        ? `${transcriptRef.current}\n${addition}`
        : addition;
      setLiveTranscript(transcriptRef.current);
      onChunkTranscribed?.(addition);
    },
    [onChunkTranscribed]
  );

  // Build a fresh MediaRecorder on the merged stream and wire up its handlers.
  const startSegment = useCallback(() => {
    const dest = destinationRef.current;
    if (!dest) return;

    // Some browsers need an explicit, supported mimeType.
    const options: MediaRecorderOptions = MediaRecorder.isTypeSupported(MIME_TYPE)
      ? { mimeType: MIME_TYPE }
      : {};

    const recorder = new MediaRecorder(dest.stream, options);
    const localChunks: BlobPart[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) localChunks.push(e.data);
    };

    recorder.onstop = async () => {
      const blob = new Blob(localChunks, { type: MIME_TYPE });

      // Transcribe this segment (best-effort; errors are non-fatal).
      try {
        if (blob.size > 0) {
          const result = await transcribeChunk(blob);
          if (!result.skipped) {
            appendTranscript(result.segments, result.text);
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Chunk transcription failed.";
        onError?.(msg);
      }

      // If recording is still active, immediately start the next segment.
      if (recordingFlagRef.current) {
        startSegment();
      } else if (pendingResolveRef.current) {
        // This was the final segment after Stop — resolve the stop() promise.
        const resolve = pendingResolveRef.current;
        pendingResolveRef.current = null;
        resolve(transcriptRef.current);
      }
    };

    mediaRecorderRef.current = recorder;
    recorder.start();

    // Schedule the end of this 30s segment.
    segmentTimeoutRef.current = window.setTimeout(() => {
      if (recorder.state !== "inactive") recorder.stop();
    }, CHUNK_SECONDS * 1000);
  }, [appendTranscript, onError]);

  // ---- public API ---------------------------------------------------------

  const startRecording = useCallback(async () => {
    try {
      // 1. Microphone audio.
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = micStream;

      // 2. System / tab audio. getDisplayMedia requires a video request in most
      //    browsers; we immediately stop the video track and keep only audio.
      let displayStream: MediaStream | null = null;
      try {
        displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        // We don't need the video — stop those tracks to avoid a preview.
        displayStream.getVideoTracks().forEach((t) => t.stop());
        displayStreamRef.current = displayStream;
      } catch {
        // User declined screen share or it's unsupported — continue mic-only.
        displayStream = null;
      }

      // 3. Merge the audio sources with the Web Audio API.
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioContext = new AudioCtx();
      audioContextRef.current = audioContext;

      const destination = audioContext.createMediaStreamDestination();
      destinationRef.current = destination;

      // Mic -> destination
      audioContext
        .createMediaStreamSource(micStream)
        .connect(destination);

      // System audio -> destination (only if we got it AND it has audio tracks)
      if (displayStream && displayStream.getAudioTracks().length > 0) {
        audioContext
          .createMediaStreamSource(displayStream)
          .connect(destination);
      }

      // 4. Analyser for the live waveform. Tap the merged destination stream.
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      audioContext
        .createMediaStreamSource(destination.stream)
        .connect(analyser);
      analyserRef.current = analyser;

      // 5. Reset state and start the first segment.
      transcriptRef.current = "";
      setLiveTranscript("");
      setElapsedSeconds(0);
      recordingFlagRef.current = true;
      setIsRecording(true);

      startSegment();

      // 6. Tick the timer every second.
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not access microphone. Please grant permission.";
      onError?.(msg);
      setIsRecording(false);
      recordingFlagRef.current = false;
    }
  }, [startSegment, onError]);

  // Stop recording. Returns the final assembled transcript once the last
  // segment finishes transcribing.
  const stopRecording = useCallback((): Promise<string> => {
    return new Promise((resolve) => {
      recordingFlagRef.current = false;
      setIsRecording(false);

      // Stop timers.
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (segmentTimeoutRef.current) {
        clearTimeout(segmentTimeoutRef.current);
        segmentTimeoutRef.current = null;
      }

      // The recorder's onstop handler will resolve this once the final segment
      // is transcribed.
      pendingResolveRef.current = resolve;

      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop(); // triggers onstop -> final transcription -> resolve
      } else {
        // Nothing recording; resolve immediately.
        pendingResolveRef.current = null;
        resolve(transcriptRef.current);
      }

      // Release hardware: stop all tracks and close the audio context.
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      displayStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      displayStreamRef.current = null;
      audioContextRef.current?.close().catch(() => undefined);
      audioContextRef.current = null;
      analyserRef.current = null;
    });
  }, []);

  return {
    isRecording,
    elapsedSeconds,
    liveTranscript,
    analyser: analyserRef, // ref to the AnalyserNode for the visualizer
    startRecording,
    stopRecording,
  };
}
