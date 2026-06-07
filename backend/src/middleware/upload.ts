/**
 * upload.ts
 * ---------
 * Multer middleware for handling audio uploads.
 *
 * We use in-memory storage (multer.memoryStorage) so the uploaded audio lands
 * in `req.file.buffer` as a Buffer. That's convenient because we immediately
 * forward it to the Whisper API and never need it on disk.
 *
 * Two configured limits:
 *   - `uploadChunk`  : for the small 30-second chunks during live recording.
 *   - `uploadFull`   : for full-file uploads in "Upload mode" (max 25MB, the
 *                      hard limit of the Whisper API).
 */

import multer from "multer";

// Keep files in memory as Buffers (not written to disk).
const storage = multer.memoryStorage();

// Accept common audio container/codec types. We are permissive here because
// browsers label MediaRecorder output inconsistently (e.g. audio/webm;codecs=opus).
const audioFileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const ok =
    file.mimetype.startsWith("audio/") ||
    file.mimetype.startsWith("video/") || // mp4/webm can be reported as video/*
    file.mimetype === "application/octet-stream";
  if (ok) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`));
  }
};

// For live recording chunks (small). 30s of webm/opus is well under 25MB,
// but we still allow up to 25MB for safety.
export const uploadChunk = multer({
  storage,
  fileFilter: audioFileFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
}).single("audio");

// For full file uploads. Whisper's hard limit is 25MB.
export const uploadFull = multer({
  storage,
  fileFilter: audioFileFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
}).single("audio");
