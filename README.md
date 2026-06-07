# AI Meeting Assistant

A browser-based AI meeting assistant. Open it in any tab, record your meeting
audio (Zoom, Google Meet, Teams, or in-person), and when you stop, it
automatically transcribes the audio and generates a full AI analysis —
summary, action items, decisions, a follow-up email, sentiment, talk-time
distribution, and topic tags. No desktop app, no browser extension.

Transcription uses **Whisper hosted on Groq** (free, OpenAI-compatible API —
no OpenAI account needed); analysis uses **Anthropic Claude (Sonnet 4)**.

---

## Features

- **Browser recording** — captures your microphone *and* system/tab audio
  (`getDisplayMedia` + `getUserMedia` merged via the Web Audio API) into a
  single `audio/webm` stream.
- **Live transcript** — audio is sent to the backend in 30-second chunks; the
  transcript fills in as you talk. Best-effort speaker labels ("Speaker 1",
  "Speaker 2") are inferred from silence gaps.
- **Live waveform + HH:MM:SS timer** and a pulsing "Recording in progress"
  indicator.
- **AI analysis (7 sections)** generated in a single Claude call returning
  structured JSON: Summary, Action Items, Key Decisions, Follow-up Email,
  Sentiment, Talk-Time Distribution, and Key Topics/Tags.
- **Meeting history** — every completed meeting is saved to MongoDB and listed
  in a searchable sidebar (filter by title or tag). Click to reopen, or delete.
- **Upload mode** — drag-and-drop or browse an audio file (`.mp3`, `.mp4`,
  `.wav`, `.webm`, `.m4a`, ≤ 25MB) and run the same pipeline.
- **Exports** — copy transcript / summary / follow-up email, download a
  formatted PDF (jsPDF), or download the transcript as `.txt`.
- **Polished SaaS UI** — dark mode by default, indigo accent, skeleton loaders
  while the AI works, and toast notifications throughout.

---

## Tech Stack

| Layer          | Technology                                             |
| -------------- | ------------------------------------------------------ |
| Frontend       | Next.js 14 (App Router), TypeScript, Tailwind CSS      |
| Backend        | Node.js, Express.js, TypeScript                        |
| Transcription  | Whisper on Groq (`whisper-large-v3-turbo`, OpenAI-compatible) |
| AI Analysis    | Anthropic Claude `claude-sonnet-4-20250514` (Messages) |
| Database       | MongoDB + Mongoose                                     |
| File handling  | Multer (in-memory)                                     |
| PDF export     | jsPDF                                                  |
| Deployment     | Vercel (frontend) + Render (backend)                   |

---

## Project Structure

```
ai-meeting-assistant/
├── backend/        Express + TypeScript API
│   └── src/
│       ├── controllers/   transcribe, analyze, meetings
│       ├── routes/        route definitions
│       ├── models/        Meeting (Mongoose)
│       ├── services/      whisperService, claudeService
│       ├── middleware/    upload (Multer)
│       └── index.ts       server entry
└── frontend/       Next.js app
    ├── app/        layout, page, globals.css
    ├── components/ Sidebar, Recorder, Analysis, Upload, shared
    ├── hooks/      useRecorder, useMeetings, useToast
    ├── lib/        api.ts (REST client)
    └── types/      index.ts (shared types)
```

---

## Prerequisites

- **Node.js 18+**
- A **MongoDB** database — local (`mongod`) or a free
  [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.
- An **Anthropic API key** — <https://console.anthropic.com/>
- A **Groq API key** (free, for Whisper transcription) — <https://console.groq.com/keys>

---

## Setup — Backend

```bash
cd backend
npm install
```

Create/edit `backend/.env`:

```
ANTHROPIC_API_KEY=your_anthropic_key_here
GROQ_API_KEY=your_groq_key_here
MONGODB_URI=mongodb://127.0.0.1:27017/ai-meeting-assistant
PORT=5000
CLIENT_ORIGIN=http://localhost:3000
```

Run it:

```bash
npm run dev      # development (ts-node-dev, auto-reload)
# or
npm run build && npm start   # production
```

You should see `MongoDB connected` and `Server listening on http://localhost:5000`.

---

## Setup — Frontend

```bash
cd frontend
npm install
```

Create/edit `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Run it:

```bash
npm run dev      # http://localhost:3000
```

Open <http://localhost:3000>.

> **Recording tip:** when the browser asks what to share, pick the meeting tab
> and tick **"Share tab audio"** so the assistant captures everyone — not just
> your mic. Recording requires `https://` or `localhost` (browser security).

---

## How it works (data flow)

1. **Record** — `useRecorder` merges mic + tab audio, records 30-second webm
   segments, and POSTs each to `/api/transcribe/chunk`.
2. **Transcribe** — the backend forwards each chunk to Whisper and returns
   text + segments; the frontend appends them to the live transcript.
3. **Analyze** — on stop, the full transcript is POSTed to `/api/analyze`,
   which asks Claude for one JSON object with all 7 sections.
4. **Persist** — the result is saved via `POST /api/meetings` and appears in the
   sidebar.

---

## API Endpoints

| Method | Path                      | Purpose                                  |
| ------ | ------------------------- | ---------------------------------------- |
| POST   | `/api/transcribe/chunk`   | Transcribe one recording chunk           |
| POST   | `/api/transcribe/full`    | Transcribe a full uploaded file          |
| POST   | `/api/analyze`            | Analyze a transcript (returns JSON)      |
| GET    | `/api/meetings`           | List meetings (newest first)             |
| GET    | `/api/meetings/:id`       | Get one meeting                          |
| POST   | `/api/meetings`           | Save a completed meeting                 |
| DELETE | `/api/meetings/:id`       | Delete a meeting                         |

---

## Deployment

### Backend → Render

1. Push this repo to GitHub.
2. On [Render](https://render.com), create a **New Web Service** from the repo.
3. Settings:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Add environment variables: `ANTHROPIC_API_KEY`, `GROQ_API_KEY`,
   `MONGODB_URI` (use a MongoDB Atlas URI in production), `PORT` (Render sets
   this automatically — the code reads `process.env.PORT`), and
   `CLIENT_ORIGIN` (your Vercel URL, e.g. `https://your-app.vercel.app`).
5. Deploy. Note the service URL (e.g. `https://your-api.onrender.com`).

### Frontend → Vercel

1. On [Vercel](https://vercel.com), import the repo.
2. Set **Root Directory** to `frontend`.
3. Add environment variable `NEXT_PUBLIC_API_URL` = your Render backend URL.
4. Deploy.

After deploying, update the backend's `CLIENT_ORIGIN` to the final Vercel URL so
CORS allows it.

---

## Notes & Limitations

- **Speaker labels are approximate.** Whisper does not do true diarization; we
  split speakers on silence gaps as a best-effort heuristic. Talk-time
  percentages are Claude's estimate from those labels.
- **25MB upload limit** is imposed by the Whisper API.
- Keep your `.env` files out of version control (a `.gitignore` is included).
- Transcription runs on Groq's free Whisper tier; Claude analysis is billed by
  Anthropic. Check each provider's current limits/pricing.

---

## License

MIT — use it freely for learning and your portfolio.
