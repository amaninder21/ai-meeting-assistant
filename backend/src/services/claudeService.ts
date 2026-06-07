/**
 * claudeService.ts
 * ----------------
 * Wraps the Anthropic Claude Messages API for AI analysis of a transcript.
 *
 * We ask Claude to return a single JSON object containing all 7 analysis
 * sections. We instruct it to return ONLY JSON (no markdown), then parse it.
 * Because models occasionally wrap JSON in ```code fences``` despite
 * instructions, we defensively strip fences before JSON.parse.
 */

import Anthropic from "@anthropic-ai/sdk";

// The exact analysis result shape we return to the frontend / DB.
export interface AnalysisResult {
  summary: string;
  actionItems: { task: string; owner: string; deadline: string | null }[];
  keyDecisions: string[];
  followUpEmail: { subject: string; body: string };
  sentiment: { label: string; explanation: string };
  talkTime: { speaker: string; percentage: number }[];
  tags: string[];
}

// The exact system prompt requested in the project brief.
const SYSTEM_PROMPT = `You are an expert meeting analyst. You will be given a meeting transcript.
Analyze it and return ONLY a valid JSON object with no markdown, no backticks, no explanation.
The JSON must follow this exact structure:
{
  "summary": "string (5-8 sentences)",
  "actionItems": [
    { "task": "string", "owner": "string", "deadline": "string or null" }
  ],
  "keyDecisions": ["string"],
  "followUpEmail": {
    "subject": "string",
    "body": "string (full email body with greeting and sign-off)"
  },
  "sentiment": {
    "label": "Positive | Neutral | Tense | Mixed",
    "explanation": "string (2-3 sentences)"
  },
  "talkTime": [
    { "speaker": "string", "percentage": number }
  ],
  "tags": ["string"]
}`;

// Model is configurable via .env (ANTHROPIC_MODEL) so you can swap it without
// touching code. Falls back to a Sonnet 4 default if not set.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set — required for AI analysis.");
  }
  return new Anthropic({ apiKey });
}

// Remove ```json ... ``` fences if the model added them despite instructions.
function stripCodeFences(text: string): string {
  let t = text.trim();
  if (t.startsWith("```")) {
    // drop the first fence line (``` or ```json) and the trailing fence
    t = t.replace(/^```[a-zA-Z]*\s*/, "").replace(/```$/, "").trim();
  }
  return t;
}

// As a final safety net, grab the substring from the first "{" to the last "}".
function extractJsonObject(text: string): string {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    return text.slice(first, last + 1);
  }
  return text;
}

/**
 * Analyze a transcript with Claude and return the structured result.
 */
export async function analyzeTranscript(transcript: string): Promise<AnalysisResult> {
  const client = getClient();

  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: transcript }],
  });

  // The response content is an array of blocks; we want the text block(s).
  const textBlock = message.content.find((block) => block.type === "text");
  const rawText =
    textBlock && textBlock.type === "text" ? textBlock.text : "";

  if (!rawText) {
    throw new Error("Claude returned no text content.");
  }

  // Clean and parse.
  let jsonStr = stripCodeFences(rawText);
  try {
    return JSON.parse(jsonStr) as AnalysisResult;
  } catch {
    // Retry with the more aggressive extraction.
    jsonStr = extractJsonObject(jsonStr);
    return JSON.parse(jsonStr) as AnalysisResult;
  }
}
