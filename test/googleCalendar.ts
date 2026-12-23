import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { vi } from 'vitest';

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Runs the real scripts/booking-calendar.gs against stand-ins for the Google
 * services it uses, and answers `fetch` with it. So the site's code and the
 * script are tested together, on a calendar kept in memory.
 */
export function fakeGoogleCalendar({ url = 'https://script.google.com/macros/s/test/exec', secret = 'secret' } = {}) {
  const events = new Map<string, Json>();
  const props = new Map<string, string>(secret ? [['SECRET', secret]] : []);
  const state = {
    /** make the next requests answer like a script that crashed */
    down: false,
    /** how many reads it takes until Google has made the Meet link */
    meetAfter: 0,
    /** drop the reply to the next `book`, after it was carried out */
    loseReply: false,
    calendarErrors: false,
  };
  const reads = new Map<string, number>();
  const logged: string[] = [];
  const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

  const live = (id: string) => {
    const e = events.get(id);
    if (!e) throw new Error('API call to calendar.events.get failed with error: Not Found');
    return e;
  };
  const withLink = (e: Json) => {
    if (e.conferenceData && !e.hangoutLink) {
      const n = reads.get(e.id) ?? 0;
      reads.set(e.id, n + 1);
      if (n >= state.meetAfter) e.hangoutLink = `https://meet.google.com/${e.id.slice(0, 10)}`;
    }
    return copy(e);
  };

  const Calendar = {
    Events: {
      insert: (body: Json, _cal: string, options: Json) => {
        if (options.conferenceDataVersion !== 1) throw new Error('conferenceData would be ignored');
        if (!/^[0-9a-v]{5,1024}$/.test(body.id)) throw new Error('Invalid resource id value');
        for (const v of Object.values(body.extendedProperties.private as Json)) if (String(v).length > 1024) throw new Error('property too long');
        if (events.has(body.id)) throw new Error('The requested identifier already exists');
        const e = { ...copy(body), status: 'confirmed', created: new Date(Date.now()).toISOString() };
        events.set(body.id, e);
        return withLink(e);
      },
      get: (_cal: string, id: string) => withLink(live(id)),
      patch: (body: Json, _cal: string, id: string) => {
        const e = live(id);
        const { extendedProperties, ...rest } = copy(body);
        Object.assign(e, rest);
        Object.assign(e.extendedProperties.private, extendedProperties?.private);
        return copy(e);
      },
      remove: (_cal: string, id: string) => {
        // Google keeps a deleted event, marked cancelled.
        live(id).status = 'cancelled';
      },
      list: (_cal: string, q: Json) => {
        const [key, value] = String(q.privateExtendedProperty ?? '=').split('=');
        return {
          items: Array.from(events.values())
            .filter((e) => e.status !== 'cancelled' && (!key || e.extendedProperties?.private?.[key] === value) && (!q.timeMin || Date.parse(e.end.dateTime) > Date.parse(q.timeMin)))
            .map(copy),
        };
      },
    },
    Freebusy: {
      query: (q: Json) => ({
        calendars: {
          primary: state.calendarErrors ? { errors: [{ reason: 'notFound' }] } : {
            busy: Array.from(events.values())
              .filter((e) => e.status !== 'cancelled' && Date.parse(e.start.dateTime) < Date.parse(q.timeMax) && Date.parse(e.end.dateTime) > Date.parse(q.timeMin))
              .map((e) => ({ start: e.start.dateTime, end: e.end.dateTime })),
          },
        },
      }),
    },
  };

  const script = vm.createContext({
    Calendar,
    Date,
    console: { error: () => {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => props.get(k) ?? null, setProperty: (k: string, v: string) => props.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: { sleep: () => {}, getUuid: () => crypto.randomUUID() },
    Logger: { log: (s: string) => logged.push(s) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text: string) => ({ text, setMimeType() { return this; } }) },
  });
  vm.runInContext(readFileSync(path.join(process.cwd(), 'scripts/booking-calendar.gs'), 'utf8'), script);

  const doPost = (contents: string): Json => JSON.parse((script as Json).doPost({ postData: { contents } }).text) as Json;

  const fetchMock = vi.fn(async (input: unknown, init?: RequestInit) => {
    if (String(input) !== url) throw new Error(`unexpected request to ${String(input)}`);
    if (state.down) return new Response('<!DOCTYPE html><title>Error</title>', { status: 200 });
    const reply = doPost(String(init?.body));
    if (state.loseReply && JSON.parse(String(init?.body)).action === 'book') {
      state.loseReply = false;
      throw new Error('timed out');
    }
    return new Response(JSON.stringify(reply), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);

  return {
    url,
    secret,
    events,
    props,
    state,
    logged,
    fetchMock,
    doPost,
    setup: () => (script as Json).setup() as void,
    /** Puts something of my own on the calendar. */
    add: (id: string, start: string, end: string) => events.set(id, { id, status: 'confirmed', summary: 'Mine', start: { dateTime: start }, end: { dateTime: end }, created: start }),
    active: () => Array.from(events.values()).filter((e) => e.status !== 'cancelled'),
  };
}
