/**
 * lib/api.ts
 * ----------
 * A thin REST client wrapping every backend endpoint. Centralizing fetch calls
 * here keeps components clean and gives us one place to handle errors.
 */

import type {
  Analysis,
  Meeting,
  NewMeeting,
  TranscribeResponse,
} from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// Helper: parse a JSON response and throw a useful error on non-2xx.
async function handleJson<T>(res: Response): Promise<T> {
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // no JSON body
  }
  if (!res.ok) {
    const message =
      (data as { error?: string })?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

// --- Transcription ---------------------------------------------------------

// Send one recording chunk (Blob) for partial transcription.
export async function transcribeChunk(blob: Blob): Promise<TranscribeResponse> {
  const form = new FormData();
  // Filename with extension is required so Whisper detects the format.
  form.append("audio", blob, "chunk.webm");
  const res = await fetch(`${API_URL}/api/transcribe/chunk`, {
    method: "POST",
    body: form,
  });
  return handleJson<TranscribeResponse>(res);
}

// Send a complete audio file (Upload mode). `onProgress` reports 0..100.
export function transcribeFull(
  file: File,
  onProgress?: (percent: number) => void
): Promise<TranscribeResponse> {
  // We use XMLHttpRequest (not fetch) because it exposes upload progress events.
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("audio", file, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/transcribe/full`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as TranscribeResponse);
        } else {
          reject(new Error(data?.error || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error("Could not parse server response."));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(form);
  });
}

// --- Analysis --------------------------------------------------------------

export async function analyzeTranscript(transcript: string): Promise<Analysis> {
  const res = await fetch(`${API_URL}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript }),
  });
  return handleJson<Analysis>(res);
}

// --- Meetings CRUD ---------------------------------------------------------

export async function getMeetings(): Promise<Meeting[]> {
  const res = await fetch(`${API_URL}/api/meetings`, { cache: "no-store" });
  return handleJson<Meeting[]>(res);
}

export async function getMeeting(id: string): Promise<Meeting> {
  const res = await fetch(`${API_URL}/api/meetings/${id}`, { cache: "no-store" });
  return handleJson<Meeting>(res);
}

export async function createMeeting(meeting: NewMeeting): Promise<Meeting> {
  const res = await fetch(`${API_URL}/api/meetings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(meeting),
  });
  return handleJson<Meeting>(res);
}

export async function deleteMeeting(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_URL}/api/meetings/${id}`, { method: "DELETE" });
  return handleJson<{ success: boolean; id: string }>(res);
}
