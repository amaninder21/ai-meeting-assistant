/**
 * routes/meetings.ts
 * ------------------
 * CRUD routes for meetings.
 */

import { Router } from "express";
import {
  getMeetings,
  getMeetingById,
  createMeeting,
  deleteMeeting,
} from "../controllers/meetingsController";

const router = Router();

router.get("/", getMeetings);
router.get("/:id", getMeetingById);
router.post("/", createMeeting);
router.delete("/:id", deleteMeeting);

export default router;
