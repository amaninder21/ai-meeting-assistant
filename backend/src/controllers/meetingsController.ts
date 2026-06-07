/**
 * meetingsController.ts
 * ---------------------
 * CRUD operations for meetings stored in MongoDB.
 *   GET    /api/meetings      -> list all (newest first)
 *   GET    /api/meetings/:id  -> single meeting
 *   POST   /api/meetings      -> create a completed meeting
 *   DELETE /api/meetings/:id  -> delete a meeting
 */

import { Request, Response } from "express";
import mongoose from "mongoose";
import Meeting from "../models/Meeting";

// GET /api/meetings — newest first.
export async function getMeetings(_req: Request, res: Response): Promise<void> {
  try {
    const meetings = await Meeting.find().sort({ date: -1 }).lean();
    res.status(200).json(meetings);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error.";
    console.error("[getMeetings] error:", msg);
    res.status(500).json({ error: `Failed to fetch meetings: ${msg}` });
  }
}

// GET /api/meetings/:id
export async function getMeetingById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid meeting id." });
      return;
    }
    const meeting = await Meeting.findById(id).lean();
    if (!meeting) {
      res.status(404).json({ error: "Meeting not found." });
      return;
    }
    res.status(200).json(meeting);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error.";
    console.error("[getMeetingById] error:", msg);
    res.status(500).json({ error: `Failed to fetch meeting: ${msg}` });
  }
}

// POST /api/meetings — save a completed meeting.
export async function createMeeting(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body;

    if (!body || typeof body !== "object") {
      res.status(400).json({ error: "Request body is required." });
      return;
    }

    // Auto-generate a title from the first line of the summary if missing.
    let title: string = (body.title || "").trim();
    if (!title) {
      const firstLine = (body.summary || "").split(/[.\n]/)[0]?.trim();
      title = firstLine && firstLine.length > 0 ? firstLine : "Untitled Meeting";
    }
    if (title.length > 120) title = title.slice(0, 117) + "...";

    const meeting = await Meeting.create({
      title,
      date: body.date ? new Date(body.date) : new Date(),
      duration: body.duration || "00:00",
      transcript: body.transcript || "",
      summary: body.summary || "",
      actionItems: Array.isArray(body.actionItems) ? body.actionItems : [],
      keyDecisions: Array.isArray(body.keyDecisions) ? body.keyDecisions : [],
      followUpEmail: body.followUpEmail || { subject: "", body: "" },
      sentiment: body.sentiment || { label: "Neutral", explanation: "" },
      talkTime: Array.isArray(body.talkTime) ? body.talkTime : [],
      tags: Array.isArray(body.tags) ? body.tags : [],
    });

    res.status(201).json(meeting);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error.";
    console.error("[createMeeting] error:", msg);
    res.status(500).json({ error: `Failed to save meeting: ${msg}` });
  }
}

// DELETE /api/meetings/:id
export async function deleteMeeting(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid meeting id." });
      return;
    }
    const deleted = await Meeting.findByIdAndDelete(id).lean();
    if (!deleted) {
      res.status(404).json({ error: "Meeting not found." });
      return;
    }
    res.status(200).json({ success: true, id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error.";
    console.error("[deleteMeeting] error:", msg);
    res.status(500).json({ error: `Failed to delete meeting: ${msg}` });
  }
}
