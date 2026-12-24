// The rules of a live class, kept free of database and page code so they can be tested alone.

export type Kind = "audio" | "video" | "screen";
export type Sent = { name: string; kind: Kind };

const MINUTE = 60_000;
/** A class may be opened this long before its start time, and this long after it. */
const EARLY = 30 * MINUTE, LATE = 180 * MINUTE;
/** A class that nobody ends closes by itself this long after its planned length. */
const OVERRUN = 60 * MINUTE;
/** Someone is in the room while their device keeps checking in. */
export const PRESENT_MS = 20_000;

export type Times = { online: boolean; startsAt: Date; minutes: number; startedAt: Date | null; endedAt: Date | null; cancelledAt: Date | null };
export type Status = "planned" | "live" | "ended" | "cancelled";

export const closesAt = (c: Times) => (c.startedAt ? new Date(c.startedAt.getTime() + c.minutes * MINUTE + OVERRUN) : null);

export function statusOf(c: Times, now = new Date()): Status {
  if (c.cancelledAt) return "cancelled";
  if (!c.startedAt) return "planned";
  return c.endedAt || now >= closesAt(c)! ? "ended" : "live";
}
export const isLive = (c: Times, now?: Date) => statusOf(c, now) === "live";

/** Why this class can't be started now, or null when it can. An ended class may be opened again within the same hours. */
export function startProblem(c: Times, ready: boolean, now = new Date()) {
  if (!ready) return "Live classes are not switched on yet.";
  if (!c.online) return "This session isn't planned as a live class. Tick that in its details first.";
  if (c.cancelledAt) return "This session was cancelled.";
  const wait = c.startsAt.getTime() - now.getTime();
  if (wait > EARLY) return "It's too early. A class can be opened from 30 minutes before its start time.";
  if (-wait > LATE) return "Its start time has passed. Set a new one in the session's details.";
  return null;
}

export const isPresent = (p: { lastSeenAt: Date; leftAt: Date | null; removedAt: Date | null }, now = Date.now()) =>
  !p.leftAt && !p.removedAt && now - p.lastSeenAt.getTime() < PRESENT_MS;

/** Staff send sound, camera and screen. Students send sound only, and only after staff let them speak. */
export const maySend = (p: { host: boolean; canSpeak: boolean }, kind: Kind) => p.host || (kind === "audio" && p.canSpeak);

/** What the offer says this line really carries, whatever the page claims it is. */
export function mediaOfLine(sdp: string, mid: string) {
  for (const part of sdp.split(/\r?\nm=/).slice(1))
    if (new RegExp(`(^|\\n)a=mid:${mid}\\r?(\\n|$)`).test(part)) return part.startsWith("audio ") ? "audio" : part.startsWith("video ") ? "video" : null;
  return null;
}

/** Phones and background tabs check in as seldom as once a minute; a longer gap means the device was gone. */
export const gapSeconds = (lastSeenAt: Date, now = Date.now()) => {
  const gap = Math.floor((now - lastSeenAt.getTime()) / 1000);
  return gap > 0 && gap < 90 ? gap : 0;
};

/** A student was there when they were in for at least half the time the class ran. */
export function wasThere(secondsIn: number, startedAt: Date, endedAt: Date) {
  const ran = (endedAt.getTime() - startedAt.getTime()) / 1000;
  return secondsIn > 0 && secondsIn >= ran / 2;
}

/* What the page may ask for. Anything else is refused before it reaches the database. */

type Sdp = { type: "offer" | "answer"; sdp: string };
export type Op =
  | { op: "look" | "start" | "end" | "join" }
  | { op: "leave" | "rtc-session"; visit: string }
  | { op: "beat"; visit: string; after: number; health: Health | null }
  | { op: "hand"; visit: string; up: boolean }
  | { op: "chat"; visit: string; text: string }
  | { op: "allow"; userId: string; on: boolean }
  | { op: "lower" | "remove" | "readmit"; userId: string }
  | { op: "chat-on"; on: boolean }
  | { op: "hide"; id: number }
  | { op: "publish"; visit: string; offer: Sdp; mid: string; kind: Kind }
  | { op: "pull"; visit: string; tracks: { sessionId: string; trackName: string; rid: "h" | "q" | null }[] }
  | { op: "renegotiate"; visit: string; answer: Sdp }
  | { op: "close"; visit: string; mids: string[]; offer: Sdp; kind: Kind | null }
  | { op: "layer"; visit: string; mids: string[]; rid: "h" | "q" };
export type Health = { hears: boolean; sees: boolean; weak: boolean };

const text = (v: unknown, min: number, max: number) => (typeof v === "string" && v.length >= min && v.length <= max ? v : null);
const id = (v: unknown) => (typeof v === "string" && /^[\w-]{1,64}$/.test(v) ? v : null);
const mid = (v: unknown) => (typeof v === "string" && /^[\w-]{1,10}$/.test(v) ? v : null);
const mids = (v: unknown) => (Array.isArray(v) && v.length > 0 && v.length <= 60 && v.every(mid) ? (v as string[]) : null);
const kind = (v: unknown) => (v === "audio" || v === "video" || v === "screen" ? v : null);
const rid = (v: unknown) => (v === "h" || v === "q" ? v : null);
const sdp = <T extends "offer" | "answer">(v: unknown, type: T) => {
  const o = v as { type?: unknown; sdp?: unknown } | null;
  const body = o && typeof o === "object" && o.type === type ? text(o.sdp, 10, 200_000) : null;
  return body ? { type, sdp: body } : null;
};

export function readOp(raw: unknown): Op | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const visit = id(r.visit);
  switch (r.op) {
    case "look": case "start": case "end": case "join": return { op: r.op };
    case "leave": case "rtc-session": return visit ? { op: r.op, visit } : null;
    case "beat": {
      const h = r.health as Record<string, unknown> | null | undefined;
      const health = h && typeof h === "object" ? { hears: h.hears === true, sees: h.sees === true, weak: h.weak === true } : null;
      return visit && Number.isSafeInteger(r.after) && (r.after as number) >= 0 && (r.after as number) < 2 ** 31 ? { op: "beat", visit, after: r.after as number, health } : null;
    }
    case "hand": return visit && typeof r.up === "boolean" ? { op: "hand", visit, up: r.up } : null;
    case "chat": {
      const body = typeof r.text === "string" ? text(r.text.trim(), 1, 500) : null;
      return visit && body ? { op: "chat", visit, text: body } : null;
    }
    case "allow": { const userId = id(r.userId); return userId && typeof r.on === "boolean" ? { op: "allow", userId, on: r.on } : null; }
    case "lower": case "remove": case "readmit": { const userId = id(r.userId); return userId ? { op: r.op, userId } : null; }
    case "chat-on": return typeof r.on === "boolean" ? { op: "chat-on", on: r.on } : null;
    case "hide": return Number.isSafeInteger(r.id) && (r.id as number) > 0 && (r.id as number) < 2 ** 31 ? { op: "hide", id: r.id as number } : null;
    case "publish": {
      const offer = sdp(r.offer, "offer"), m = mid(r.mid), k = kind(r.kind);
      return visit && offer && m && k ? { op: "publish", visit, offer, mid: m, kind: k } : null;
    }
    case "pull": {
      if (!visit || !Array.isArray(r.tracks) || !r.tracks.length || r.tracks.length > 20) return null;
      const tracks = r.tracks.map((t) => ({ sessionId: id(t?.sessionId), trackName: id(t?.trackName), rid: rid(t?.rid) }));
      return tracks.every((t) => t.sessionId && t.trackName) ? { op: "pull", visit, tracks: tracks as { sessionId: string; trackName: string; rid: "h" | "q" | null }[] } : null;
    }
    case "renegotiate": { const answer = sdp(r.answer, "answer"); return visit && answer ? { op: "renegotiate", visit, answer } : null; }
    case "close": { const offer = sdp(r.offer, "offer"), m = mids(r.mids); return visit && offer && m ? { op: "close", visit, mids: m, offer, kind: kind(r.kind) } : null; }
    case "layer": { const m = mids(r.mids), x = rid(r.rid); return visit && m && x ? { op: "layer", visit, mids: m, rid: x } : null; }
    default: return null;
  }
}
