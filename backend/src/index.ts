/**
 * index.ts
 * --------
 * The Express server entry point.
 *   - loads environment variables
 *   - connects to MongoDB
 *   - configures CORS + JSON parsing
 *   - mounts the three route groups
 *   - starts listening
 */

import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import mongoose from "mongoose";

import transcribeRoutes from "./routes/transcribe";
import analyzeRoutes from "./routes/analyze";
import meetingsRoutes from "./routes/meetings";

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";

// --- Middleware ------------------------------------------------------------

// Allow the Next.js frontend to call this API.
app.use(
  cors({
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

// Parse JSON bodies. Transcripts can be long, so raise the limit.
app.use(express.json({ limit: "10mb" }));

// --- Health check ----------------------------------------------------------
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", service: "ai-meeting-assistant-backend" });
});

app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok" });
});

// --- Routes ----------------------------------------------------------------
app.use("/api/transcribe", transcribeRoutes);
app.use("/api/analyze", analyzeRoutes);
app.use("/api/meetings", meetingsRoutes);

// --- 404 handler -----------------------------------------------------------
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found." });
});

// --- Global error handler (e.g. multer file-size errors) -------------------
// Express identifies error handlers by their 4-argument signature.
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[unhandled error]", err.message);
  res.status(500).json({ error: err.message || "Internal server error." });
});

// --- Boot: connect to Mongo, then start the server -------------------------
async function start(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error("MONGODB_URI is not set. Add it to backend/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log("MongoDB connected");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("MongoDB connection error:", msg);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
    console.log(`CORS allowed origin: ${CLIENT_ORIGIN}`);
  });
}

start();
