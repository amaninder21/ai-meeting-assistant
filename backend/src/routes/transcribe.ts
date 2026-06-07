/**
 * routes/transcribe.ts
 * --------------------
 * Routes for transcription. The multer middleware (uploadChunk / uploadFull)
 * parses the multipart/form-data audio file BEFORE the controller runs, placing
 * it on req.file.
 */

import { Router } from "express";
import { uploadChunk, uploadFull } from "../middleware/upload";
import { transcribeChunk, transcribeFull } from "../controllers/transcribeController";

const router = Router();

router.post("/chunk", uploadChunk, transcribeChunk);
router.post("/full", uploadFull, transcribeFull);

export default router;
