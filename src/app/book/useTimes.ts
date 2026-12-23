"use client";

import { useCallback, useEffect, useState } from 'react';
import { HOURS } from '@/lib/booking';

export type Times =
  | { state: 'loading' }
  | { state: 'failed'; error: string }
  | { state: 'ready'; times: string[]; missing: string[] };

const GENERIC = 'The calendar did not load.';

/** The open times from the server, and a way to ask again. */
export function useTimes() {
  const [times, setTimes] = useState<Times>({ state: 'loading' });

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/booking', { cache: 'no-store' });
      const data = (await res.json().catch(() => null)) as { times?: string[]; missing?: string[]; error?: string } | null;
      if (res.ok && Array.isArray(data?.times)) setTimes({ state: 'ready', times: data.times, missing: data.missing ?? [] });
      else setTimes({ state: 'failed', error: typeof data?.error === 'string' ? data.error : GENERIC });
    } catch {
      setTimes({ state: 'failed', error: GENERIC });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { times, reload: load };
}

/** The visitor's own time zone. The server and the first render use mine, so the HTML matches. */
export function useTimeZone(): string {
  const [zone, setZone] = useState<string>(HOURS.timeZone);
  useEffect(() => {
    setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || HOURS.timeZone);
  }, []);
  return zone;
}
