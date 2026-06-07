/**
 * types/index.ts
 * --------------
 * All shared TypeScript types for the frontend live here so every component
 * imports from one source of truth.
 */

// One transcript segment returned by Whisper (best-effort speaker labeling).
export interface TranscriptSegment {
  speaker: string;
  text: string;
  start: number;
  end: number;
}

// A single action item.
export interface ActionItem {
  task: string;
  owner: string;
  deadline: string | null;
}

// One speaker's share of talk time.
export interface TalkTime {
  speaker: string;
  percentage: number;
}

// The follow-up email draft.
export interface FollowUpEmail {
  subject: string;
  body: string;
}

// Overall meeting sentiment.
export interface Sentiment {
  label: "Positive" | "Neutral" | "Tense" | "Mixed" | string;
  explanation: string;
}

// The structured analysis returned by the backend (Claude).
export interface Analysis {
  summary: string;
  actionItems: ActionItem[];
  keyDecisions: string[];
  followUpEmail: FollowUpEmail;
  sentiment: Sentiment;
  talkTime: TalkTime[];
  tags: string[];
}

// A meeting persisted in MongoDB and returned by the API.
export interface Meeting extends Analysis {
  _id: string;
  title: string;
  date: string; // ISO string from the API
  duration: string; // e.g. "32:14"
  transcript: string;
  createdAt?: string;
  updatedAt?: string;
}

// Payload used to create a meeting (no _id yet).
export type NewMeeting = Omit<Meeting, "_id" | "createdAt" | "updatedAt">;

// App mode toggle.
export type Mode = "record" | "upload";

// Toast notification model.
export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: number;
  type: ToastType;
  message: string;
}

// Response shapes from the transcription endpoints.
export interface TranscribeResponse {
  text: string;
  segments: TranscriptSegment[];
  skipped?: boolean;
}
