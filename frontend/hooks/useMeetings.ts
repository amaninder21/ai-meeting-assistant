/**
 * useMeetings.ts
 * --------------
 * Manages the list of saved meetings: loading them, creating, and deleting.
 * Components use this hook to keep the sidebar in sync with the database.
 */

import { useCallback, useEffect, useState } from "react";
import * as api from "@/lib/api";
import type { Meeting, NewMeeting } from "@/types";

export function useMeetings() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all meetings from the backend.
  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getMeetings();
      setMeetings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load meetings.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Load once on mount.
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Persist a new meeting and prepend it to the local list.
  const addMeeting = useCallback(async (meeting: NewMeeting): Promise<Meeting> => {
    const saved = await api.createMeeting(meeting);
    setMeetings((prev) => [saved, ...prev]);
    return saved;
  }, []);

  // Delete a meeting and remove it locally.
  const removeMeeting = useCallback(async (id: string): Promise<void> => {
    await api.deleteMeeting(id);
    setMeetings((prev) => prev.filter((m) => m._id !== id));
  }, []);

  return { meetings, loading, error, refresh, addMeeting, removeMeeting };
}
