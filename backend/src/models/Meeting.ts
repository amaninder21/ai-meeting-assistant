/**
 * Meeting.ts
 * ----------
 * Mongoose model for a completed meeting. This defines the exact shape of a
 * meeting document stored in MongoDB. The schema mirrors the structure the
 * frontend expects, so the same object can flow from analysis -> DB -> UI.
 */

import mongoose, { Schema, Document, Model } from "mongoose";

// A single action item extracted from the transcript.
export interface IActionItem {
  task: string;
  owner: string;
  deadline: string | null;
}

// One speaker's estimated share of the talking.
export interface ITalkTime {
  speaker: string;
  percentage: number;
}

// The follow-up email draft.
export interface IFollowUpEmail {
  subject: string;
  body: string;
}

// Overall sentiment of the meeting.
export interface ISentiment {
  label: string; // "Positive" | "Neutral" | "Tense" | "Mixed"
  explanation: string;
}

// The full meeting document interface (used for strong typing in controllers).
export interface IMeeting extends Document {
  title: string;
  date: Date;
  duration: string;
  transcript: string;
  summary: string;
  actionItems: IActionItem[];
  keyDecisions: string[];
  followUpEmail: IFollowUpEmail;
  sentiment: ISentiment;
  talkTime: ITalkTime[];
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

// Sub-schemas (defined with { _id: false } so they don't get their own ids).
const ActionItemSchema = new Schema<IActionItem>(
  {
    task: { type: String, required: true },
    owner: { type: String, default: "Unassigned" },
    deadline: { type: String, default: null },
  },
  { _id: false }
);

const TalkTimeSchema = new Schema<ITalkTime>(
  {
    speaker: { type: String, required: true },
    percentage: { type: Number, required: true },
  },
  { _id: false }
);

const FollowUpEmailSchema = new Schema<IFollowUpEmail>(
  {
    subject: { type: String, default: "" },
    body: { type: String, default: "" },
  },
  { _id: false }
);

const SentimentSchema = new Schema<ISentiment>(
  {
    label: { type: String, default: "Neutral" },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

// The top-level meeting schema. `timestamps: true` adds createdAt/updatedAt.
const MeetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true },
    date: { type: Date, default: Date.now },
    duration: { type: String, default: "00:00" },
    transcript: { type: String, default: "" },
    summary: { type: String, default: "" },
    actionItems: { type: [ActionItemSchema], default: [] },
    keyDecisions: { type: [String], default: [] },
    followUpEmail: { type: FollowUpEmailSchema, default: () => ({}) },
    sentiment: { type: SentimentSchema, default: () => ({}) },
    talkTime: { type: [TalkTimeSchema], default: [] },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

// Reuse the model if it already exists (prevents OverwriteModelError on hot reload).
const Meeting: Model<IMeeting> =
  mongoose.models.Meeting || mongoose.model<IMeeting>("Meeting", MeetingSchema);

export default Meeting;
