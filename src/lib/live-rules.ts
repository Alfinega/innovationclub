// The rules of a live class, kept free of database and page code so they can be tested alone.
import { readStep, type Step } from "./board";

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

/** The class's settings that decide who hears whom. */
export type Floor = { openMic: boolean; breakouts: number };
type Place = { host: boolean; canSpeak: boolean; room: number | null };

/**
 * Staff send sound, camera and screen. Students send sound only: when staff let them speak, when every
 * microphone is open, or when they are in a breakout room.
 */
export const maySend = (p: Place, kind: Kind, c: Floor) =>
  p.host || (kind === "audio" && (p.canSpeak || c.openMic || (c.breakouts > 0 && p.room !== null)));

/** While breakout rooms are open, people hear and see only those in the same room. */
export const together = (a: { room: number | null }, b: { room: number | null }, c: Floor) => !c.breakouts || a.room === b.room;

/** A message is for the room it was written in. Room 0 is every room. */
export const mayRead = (message: { room: number | null }, reader: { room: number | null }, c: Floor) =>
  message.room === 0 || message.room === (c.breakouts ? reader.room : null);

export function roomsProblem(rooms: number, people: number) {
  if (rooms < 2 || rooms > 20) return "Choose from 2 to 20 rooms.";
  if (people < rooms) return people ? `Only ${people} ${people === 1 ? "person is" : "people are"} here to share out. Choose fewer rooms, or wait for more to join.` : "Nobody is here to share out yet.";
  return null;
}

/** Shares people out at random, with rooms as even as they can be. */
export function shareOut(people: string[], rooms: number, random = Math.random) {
  const order = [...people];
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return new Map(order.map((p, i) => [p, (i % rooms) + 1]));
}

/** Whether a session is meant for a student of this class. No class ticked means the whole school. */
export const isFor = (s: { staffOnly: boolean; classes: string[] }, className: string) => !s.staffOnly && (!s.classes.length || s.classes.includes(className));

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
  | { op: "look" | "start" | "end" | "join" | "rooms-close" }
  | { op: "leave" | "rtc-session"; visit: string }
  | { op: "beat"; visit: string; after: number; drawn: number; health: Health | null }
  | { op: "hand"; visit: string; up: boolean }
  | { op: "chat"; visit: string; text: string; everyRoom: boolean }
  | { op: "draw"; visit: string; step: Step }
  | { op: "allow"; userId: string; on: boolean }
  | { op: "remove" | "readmit"; userId: string }
  /** One person, or everyone when no one is named. */
  | { op: "lower" | "admit"; userId: string | null }
  | { op: "chat-on" | "open-mic" | "waiting-room"; on: boolean }
  | { op: "rooms-open"; rooms: number }
  | { op: "room-move"; userId: string; room: number | null }
  | { op: "room-visit"; visit: string; room: number | null }
  | { op: "hide"; id: number }
  | { op: "publish"; visit: string; offer: Sdp; mid: string; kind: Kind }
  | { op: "pull"; visit: string; tracks: { sessionId: string; trackName: string; rid: "h" | "q" | null }[] }
  | { op: "renegotiate"; visit: string; answer: Sdp }
  | { op: "close"; visit: string; mids: string[]; offer: Sdp; kind: Kind | null }
  | { op: "layer"; visit: string; mids: string[]; rid: "h" | "q" };
export type Health = { hears: boolean; sees: boolean; screen: boolean; weak: boolean; delay: number | null; lost: number; used: number; soundOnly: boolean };

const text = (v: unknown, min: number, max: number) => (typeof v === "string" && v.length >= min && v.length <= max ? v : null);
const id = (v: unknown) => (typeof v === "string" && /^[\w-]{1,64}$/.test(v) ? v : null);
const mid = (v: unknown) => (typeof v === "string" && /^[\w-]{1,10}$/.test(v) ? v : null);
const mids = (v: unknown) => (Array.isArray(v) && v.length > 0 && v.length <= 60 && v.every(mid) ? (v as string[]) : null);
const kind = (v: unknown) => (v === "audio" || v === "video" || v === "screen" ? v : null);
const rid = (v: unknown) => (v === "h" || v === "q" ? v : null);
const whole = (v: unknown, least: number, most: number) => (Number.isSafeInteger(v) && (v as number) >= least && (v as number) <= most ? (v as number) : null);
const measure = (v: unknown, most: number) => (typeof v === "number" && v >= 0 && v <= most ? Math.round(v * 10) / 10 : null);
/** Room 1 to 20, or null for the main room. Anything else is undefined. */
const roomNo = (v: unknown) => (v === null ? null : whole(v, 1, 20) ?? undefined);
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
    case "look": case "start": case "end": case "join": case "rooms-close": return { op: r.op };
    case "leave": case "rtc-session": return visit ? { op: r.op, visit } : null;
    case "beat": {
      const h = r.health as Record<string, unknown> | null | undefined;
      const health = h && typeof h === "object" ? {
        hears: h.hears === true, sees: h.sees === true, screen: h.screen === true, weak: h.weak === true, soundOnly: h.soundOnly === true,
        delay: measure(h.delay, 60_000), lost: measure(h.lost, 100) ?? 0, used: measure(h.used, 1e6) ?? 0,
      } : null;
      const after = whole(r.after, 0, 2 ** 31 - 1), drawn = whole(r.drawn, 0, 2 ** 31 - 1);
      return visit && after !== null && drawn !== null ? { op: "beat", visit, after, drawn, health } : null;
    }
    case "hand": return visit && typeof r.up === "boolean" ? { op: "hand", visit, up: r.up } : null;
    case "chat": {
      const body = typeof r.text === "string" ? text(r.text.trim(), 1, 500) : null;
      return visit && body ? { op: "chat", visit, text: body, everyRoom: r.everyRoom === true } : null;
    }
    case "draw": { const step = readStep(r.step); return visit && step ? { op: "draw", visit, step } : null; }
    case "allow": { const userId = id(r.userId); return userId && typeof r.on === "boolean" ? { op: "allow", userId, on: r.on } : null; }
    case "remove": case "readmit": { const userId = id(r.userId); return userId ? { op: r.op, userId } : null; }
    case "lower": case "admit": { const userId = id(r.userId); return userId || r.userId === undefined ? { op: r.op, userId } : null; }
    case "chat-on": case "open-mic": case "waiting-room": return typeof r.on === "boolean" ? { op: r.op, on: r.on } : null;
    case "rooms-open": { const rooms = whole(r.rooms, 1, 100); return rooms ? { op: "rooms-open", rooms } : null; }
    case "room-move": { const userId = id(r.userId), room = roomNo(r.room); return userId && room !== undefined ? { op: "room-move", userId, room } : null; }
    case "room-visit": { const room = roomNo(r.room); return visit && room !== undefined ? { op: "room-visit", visit, room } : null; }
    case "hide": { const n = whole(r.id, 1, 2 ** 31 - 1); return n ? { op: "hide", id: n } : null; }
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
