/**
 * transcribeController.ts
 * -----------------------
 * Handles the two transcription endpoints:
 *   - transcribeChunk : a 30-second slice during live recording.
 *   - transcribeFull  : a complete uploaded audio file (Upload mode).
 *
 * Both forward the audio buffer to whisperService and return the transcript.
 */

import { Request, Response } from "express";
import { transcribeAudio } from "../services/whisperService";

// Whisper rejects audio that is essentially empty. A webm/opus chunk under a
// few hundred bytes is effectively silence/no audio, so we skip it gracefully.
const MIN_CHUNK_BYTES = 2000;

/**
 * POST /api/transcribe/chunk
 * Receives a single audio chunk and returns a partial transcript + segments.
 */
export async function transcribeChunk(req: Request, res: Response): Promise<void> {
  try {
    if (!req.file || !req.file.buffer) {
      res.status(400).json({ error: "No audio chunk provided." });
      return;
    }

    // Skip chunks that are too small to contain real audio.
    if (req.file.buffer.length < MIN_CHUNK_BYTES) {
      res.status(200).json({ text: "", segments: [], skipped: true });
      return;
    }

    const result = await transcribeAudio(req.file.buffer, "audio.webm");
    res.status(200).json({ text: result.text, segments: result.segments });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown transcription error.";
    console.error("[transcribeChunk] error:", msg);
    res.status(500).json({ error: `Chunk transcription failed: ${msg}` });
  }
}

/**
 * POST /api/transcribe/full
 * Receives a complete audio file (Upload mode) and returns the full transcript.
 */
export async function transcribeFull(req: Request, res: Response): Promise<void> {
  try {
    if (!req.file || !req.file.buffer) {
      res.status(400).json({ error: "No audio file provided." });
      return;
    }

    // Preserve the original extension when possible so Whisper detects format.
    const original = req.file.originalname || "audio.webm";
    const filename = /\.[a-zA-Z0-9]+$/.test(original) ? original : "audio.webm";

    const result = await transcribeAudio(req.file.buffer, filename);
    res.status(200).json({ text: result.text, segments: result.segments });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown transcription error.";
    console.error("[transcribeFull] error:", msg);
    res.status(500).json({ error: `Full transcription failed: ${msg}` });
  }
}
