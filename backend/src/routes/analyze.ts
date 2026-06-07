/**
 * routes/analyze.ts
 * -----------------
 * Route for AI analysis. Expects JSON body { transcript: string }.
 */

import { Router } from "express";
import { analyze } from "../controllers/analyzeController";

const router = Router();

router.post("/", analyze);

export default router;
