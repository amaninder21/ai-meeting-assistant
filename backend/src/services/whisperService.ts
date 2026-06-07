/**
 * whisperService.ts
 * -----------------
 * Wraps a Whisper transcription API. We use GROQ, which hosts Whisper behind an
 * OpenAI-COMPATIBLE API. That means we can reuse the official `openai` SDK and
 * simply point its baseURL at Groq and pass a Groq key — no OpenAI account
 * needed. The model name is Groq's (`whisper-large-v3-turbo`).
 *
 * Get a free key at https://console.groq.com/keys
 *
 * Whisper turns audio into text. We use the `verbose_json` response format so
 * we also get back time-stamped *segments*. We use those segments to do a
 * best-effort "speaker" split: Whisper does NOT do real diarization, but when
 * there is a noticeable silence gap between two segments, that's often a
 * speaker change, so we bump the speaker label. It's an approximation — good
 * enough for a portfolio demo and clearly explained as such.
 */

import OpenAI, { toFile } from "openai";

// One transcript line with a best-effort speaker label and timing.
export interface TranscriptSegment {
  speaker: string;
  text: string;
  start: number;
  end: number;
}

// Result returned to controllers.
export interface WhisperResult {
  text: string; // plain concatenated transcript
  segments: TranscriptSegment[]; // labeled segments
}

// Groq's OpenAI-compatible endpoint.
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

// Groq's Whisper model. "turbo" is fast and accurate; swap to "whisper-large-v3"
// for maximum accuracy if you prefer.
const WHISPER_MODEL = "whisper-large-v3-turbo";

// Lazily create the client so the app can boot even if the key is missing,
// and we only throw a clear error when transcription is actually attempted.
function getClient(): OpenAI {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not set — required for Whisper transcription via Groq.");
  }
  // Reuse the OpenAI SDK but point it at Groq.
  return new OpenAI({ apiKey, baseURL: GROQ_BASE_URL });
}

// If the gap (in seconds) between two segments exceeds this, we treat it as a
// likely speaker change. Tune this if you like.
const SPEAKER_GAP_THRESHOLD = 1.5;

/**
 * Transcribe an audio buffer.
 * @param buffer    Raw audio bytes (from multer memory storage).
 * @param filename  Filename WITH extension — Whisper requires this to detect
 *                  the format. We default to "audio.webm".
 */
export async function transcribeAudio(
  buffer: Buffer,
  filename = "audio.webm"
): Promise<WhisperResult> {
  const client = getClient();

  // The SDK's `toFile` helper builds a proper file object with a filename so
  // the multipart upload carries the extension Whisper needs.
  const file = await toFile(buffer, filename);

  const response = await client.audio.transcriptions.create({
    file,
    model: WHISPER_MODEL,
    response_format: "verbose_json", // gives us segments + timestamps
  });

  // `verbose_json` returns { text, segments: [...] }. The TS types for the
  // verbose response are loose, so we read defensively.
  const fullText = (response as unknown as { text?: string }).text ?? "";
  const rawSegments =
    (response as unknown as { segments?: Array<{ text: string; start: number; end: number }> })
      .segments ?? [];

  const segments: TranscriptSegment[] = [];
  let currentSpeaker = 1;
  let previousEnd: number | null = null;

  for (const seg of rawSegments) {
    // If there is a long gap since the last segment ended, assume a new speaker.
    if (previousEnd !== null && seg.start - previousEnd > SPEAKER_GAP_THRESHOLD) {
      currentSpeaker = currentSpeaker === 1 ? 2 : 1; // alternate 1 <-> 2 (best effort)
    }
    segments.push({
      speaker: `Speaker ${currentSpeaker}`,
      text: seg.text.trim(),
      start: seg.start,
      end: seg.end,
    });
    previousEnd = seg.end;
  }

  return { text: fullText.trim(), segments };
}
