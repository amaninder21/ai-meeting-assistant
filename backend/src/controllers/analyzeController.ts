/**
 * analyzeController.ts
 * --------------------
 * Handles POST /api/analyze. Receives a full transcript string and returns the
 * structured 7-section analysis produced by Claude.
 */

import { Request, Response } from "express";
import { analyzeTranscript } from "../services/claudeService";

export async function analyze(req: Request, res: Response): Promise<void> {
  try {
    const { transcript } = req.body as { transcript?: string };

    if (!transcript || typeof transcript !== "string" || transcript.trim().length === 0) {
      res.status(400).json({ error: "A non-empty 'transcript' string is required." });
      return;
    }

    const analysis = await analyzeTranscript(transcript);
    res.status(200).json(analysis);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown analysis error.";
    console.error("[analyze] error:", msg);
    res.status(500).json({ error: `Analysis failed: ${msg}` });
  }
}
