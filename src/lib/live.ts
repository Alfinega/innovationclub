import "server-only";
import { randomBytes } from "node:crypto";
import type { ClubSession, LiveSeat, Prisma } from "@prisma/client";
import { audit, notify, Problem } from "./actions";
import { isStaff, mayUseSchool, type Me } from "./auth";
import { db } from "./db";
import { closesAt, gapSeconds, isFor, isLive, isPresent, mayRead, maySend, mediaOfLine, roomsProblem, shareOut, startProblem, statusOf, together, wasThere, type Op, type Sent } from "./live-rules";
import { cutOff, closeTracks, iceServers, newSession, preferLayer, publishTrack, pullTracks, realtimeReady, renegotiate } from "./realtime";
import { publicName } from "./rules";
import { clean } from "./word-filter";

/** Staff run the classes of their own school, and an admin any. Active students it is meant for may join. Nobody else may even look. */
export function placeIn(me: Me, session: { schoolId: string; staffOnly: boolean; classes: string[] }): "host" | "student" | null {
  if (isStaff(me)) return mayUseSchool(me, session.schoolId) ? "host" : null;
  return me.student?.status === "ACTIVE" && me.student.schoolId === session.schoolId && isFor(session, me.student.className) ? "student" : null;
}

/** The sessions a student may see: those for the whole school or for their class. */
const seenBy = (className: string) => ({ staffOnly: false, OR: [{ classes: { isEmpty: true } }, { classes: { has: className } }] }) satisfies Prisma.ClubSessionWhereInput;

/** Staff see every session of the school, students those meant for them. */
export const visibleTo = (me: Me): Prisma.ClubSessionWhereInput => (isStaff(me) ? {} : seenBy(me.student?.className ?? ""));

/** Everyone a session is meant for, to tell them about it: its students, or the school's staff for a staff meeting. */
export async function audienceOf(c: { schoolId: string; staffOnly: boolean; classes: string[] }) {
  if (c.staffOnly) return (await db.user.findMany({ where: { schoolId: c.schoolId, role: { in: ["OPERATOR", "PATRON"] }, active: true }, select: { id: true } })).map((u) => u.id);
  return (await db.student.findMany({ where: { schoolId: c.schoolId, status: "ACTIVE", ...(c.classes.length && { className: { in: c.classes } }) }, select: { userId: true } })).map((x) => x.userId);
}

/** The person has since joined on another screen, which now speaks for them. */
export class Moved extends Problem {}
/** Their page was closed or put to sleep and is back. It joins again by itself. */
export class Away extends Problem {}

const sent = (seat: { tracks: Prisma.JsonValue }) => seat.tracks as Sent[];
const key = (sessionId: string, userId: string) => ({ sessionId_userId: { sessionId, userId } });

export async function runOp(me: Me, c: ClubSession, host: boolean, o: Op): Promise<object> {
  const now = new Date();
  const mine = key(c.id, me.id);
  const seat = await db.liveSeat.findUnique({ where: mine });
  if (seat?.removedAt && o.op !== "look") return { removed: true };

  const needHost = () => { if (!host) throw new Problem("Only the class's staff can do that."); };
  const needLive = () => { if (!isLive(c, now)) throw new Problem(statusOf(c, now) === "planned" ? "This class hasn't started yet." : "This class has ended."); };
  const atSeat = (visit: string): LiveSeat => {
    needLive();
    if (!seat) throw new Away("Join the class first.");
    if (seat.visit !== visit) throw new Moved("You joined this class on another screen, so this one has stopped.");
    if (seat.leftAt) throw new Away("Join the class first.");
    if (seat.waiting) throw new Problem("You haven't been let in yet.");
    return seat;
  };
  // Staff share students out. In a staff meeting, whoever opens the rooms shares out the others.
  const mayBePlaced = (s: LiveSeat) => (c.staffOnly ? s.userId !== me.id : !s.host);
  const needRoom = (n: number | null) => {
    needLive();
    if (!c.breakouts) throw new Problem("Breakout rooms aren't open.");
    if (n !== null && n > c.breakouts) throw new Problem("That room doesn't exist.");
  };
  const connected = (visit: string) => {
    const s = atSeat(visit);
    if (!s.rtcSessionId) throw new Problem("The video isn't connected yet.");
    return { ...s, rtcSessionId: s.rtcSessionId };
  };

  switch (o.op) {
    case "look":
      return { status: statusOf(c, now), startsAt: c.startsAt, removed: Boolean(seat?.removedAt), minutesIn: host || !seat ? null : Math.round(seat.secondsIn / 60), problem: host ? startProblem(c, realtimeReady(), now) : null };

    case "start": {
      needHost();
      if (isLive(c, now)) return { ok: true };
      const problem = startProblem(c, realtimeReady(), now);
      if (problem) throw new Problem(problem);
      // The start time is part of the condition, so two people pressing Start together open one class and send one notice.
      const opened = await db.clubSession.updateMany({ where: { id: c.id, startedAt: c.startedAt, endedAt: c.endedAt }, data: { startedAt: now, endedAt: null, breakouts: 0 } });
      if (opened.count) {
        await audit(me.id, "CLASS_START", { sessionId: c.id });
        if (!c.startedAt) {
          const people = (await audienceOf(c)).filter((u) => u !== me.id);
          await notify(people, `Live now: ${c.title}`, "/dashboard/sessions", `Your ${c.staffOnly ? "staff meeting" : "class"} has started. Open Sessions to join.`);
        }
      }
      return { ok: true };
    }

    case "end": {
      needHost();
      if (!isLive(c, now)) return { ok: true };
      const ended = await db.clubSession.updateMany({ where: { id: c.id, endedAt: null }, data: { endedAt: now, breakouts: 0 } });
      if (!ended.count) return { ok: true };
      const seats = await db.liveSeat.findMany({ where: { sessionId: c.id, host: false }, include: { user: { select: { student: { select: { id: true } } } } } });
      const marks = seats.flatMap((s) => (s.user.student && wasThere(s.secondsIn, c.startedAt!, now) ? [{ sessionId: c.id, studentId: s.user.student.id, status: "PRESENT" as const }] : []));
      // Marks that staff made by hand are never changed.
      if (marks.length) await db.attendance.createMany({ data: marks, skipDuplicates: true });
      await db.liveSeat.updateMany({ where: { sessionId: c.id }, data: { tracks: [], handUpAt: null, canSpeak: false, waiting: false, room: null } });
      await audit(me.id, "CLASS_END", { sessionId: c.id, present: marks.length });
      return { ok: true };
    }

    case "join": {
      needLive();
      const visit = randomBytes(12).toString("hex");
      const fresh = { visit, host, leftAt: null, lastSeenAt: now, rtcSessionId: null, tracks: [], handUpAt: null };
      // Someone who was let in once goes straight back in.
      const placed = await db.liveSeat.upsert({
        where: mine, create: { sessionId: c.id, userId: me.id, ...fresh, waiting: c.waitingRoom && !host },
        update: { ...fresh, ...(!c.waitingRoom && { waiting: false }), ...(!c.breakouts && { room: null }) },
      });
      if (placed.waiting) return { visit, status: "live", waiting: true };
      return { visit, iceServers: await iceServers((closesAt(c)!.getTime() - now.getTime()) / 1000), ...(await room(me, c, host, 0, 0)) };
    }

    case "beat": {
      if (!isLive(c, now)) return { status: statusOf(c, now) };
      if (seat?.waiting && !seat.leftAt && seat.visit === o.visit) {
        // Nothing about the room is told to someone who hasn't been let in, and the wait isn't time in class.
        await db.liveSeat.update({ where: mine, data: { lastSeenAt: now } });
        return { status: "live", waiting: true };
      }
      const s = atSeat(o.visit);
      // The last check-in is part of the condition, so the same seconds are never counted twice.
      await db.liveSeat.updateMany({
        where: { sessionId: c.id, userId: me.id, lastSeenAt: s.lastSeenAt },
        data: { lastSeenAt: now, secondsIn: { increment: gapSeconds(s.lastSeenAt, now.getTime()) }, ...(o.health && { health: o.health }) },
      });
      return room(me, c, host, o.after, o.drawn);
    }

    case "leave":
      if (seat && !seat.leftAt && seat.visit === o.visit)
        await db.liveSeat.update({ where: mine, data: { leftAt: now, tracks: [], handUpAt: null, secondsIn: { increment: isLive(c, now) && !seat.waiting ? gapSeconds(seat.lastSeenAt, now.getTime()) : 0 } } });
      return { ok: true };

    case "hand":
      atSeat(o.visit);
      await db.liveSeat.update({ where: mine, data: { handUpAt: o.up ? now : null } });
      return { ok: true };

    case "chat": {
      const s = atSeat(o.visit);
      if (o.everyRoom) needHost();
      if (!c.chatOn && !host) throw new Problem("The chat is paused.");
      const last = await db.liveMessage.findFirst({ where: { sessionId: c.id, userId: me.id }, orderBy: { id: "desc" } });
      if (last && now.getTime() - last.createdAt.getTime() < 1500) throw new Problem("Wait a moment before you send another message.");
      const body = clean(o.text, !host);
      if (!body) throw new Problem("That message can't be sent. It has words that aren't allowed here.");
      await db.liveMessage.create({ data: { sessionId: c.id, userId: me.id, body, room: c.breakouts ? (o.everyRoom ? 0 : s.room) : null } });
      return { ok: true };
    }
    case "draw": {
      needHost();
      atSeat(o.visit);
      if ("text" in o.step && o.step.text) {
        const words = clean(o.step.text, false);
        if (!words) throw new Problem("Those words can't go on the board.");
        o.step.text = words;
      }
      return { id: (await db.liveStroke.create({ data: { sessionId: c.id, step: o.step } })).id };
    }

    case "allow": {
      needHost(); needLive();
      const target = await db.liveSeat.findUnique({ where: key(c.id, o.userId) });
      if (!target || target.host || target.removedAt) throw new Problem("That student isn't in this class.");
      await db.liveSeat.update({ where: key(c.id, o.userId), data: o.on ? { canSpeak: true, handUpAt: null } : { canSpeak: false, tracks: [] } });
      return { ok: true };
    }
    case "lower":
      needHost();
      await db.liveSeat.updateMany({ where: { sessionId: c.id, ...(o.userId && { userId: o.userId }) }, data: { handUpAt: null } });
      return { ok: true };

    /* The waiting room and breakout rooms */

    case "waiting-room":
      needHost();
      await db.clubSession.update({ where: { id: c.id }, data: { waitingRoom: o.on } });
      if (!o.on) await db.liveSeat.updateMany({ where: { sessionId: c.id, waiting: true }, data: { waiting: false } });
      return { ok: true };
    case "admit":
      needHost();
      await db.liveSeat.updateMany({ where: { sessionId: c.id, waiting: true, ...(o.userId && { userId: o.userId }) }, data: { waiting: false } });
      return { ok: true };
    case "open-mic":
      needHost();
      await db.clubSession.update({ where: { id: c.id }, data: { openMic: o.on } });
      return { ok: true };

    case "rooms-open": {
      needHost(); needLive();
      const here = (await db.liveSeat.findMany({ where: { sessionId: c.id, waiting: false } })).filter((s) => isPresent(s, now.getTime()) && mayBePlaced(s));
      const problem = roomsProblem(o.rooms, here.length);
      if (problem) throw new Problem(problem);
      const opened = await db.clubSession.updateMany({ where: { id: c.id, breakouts: 0 }, data: { breakouts: o.rooms } });
      if (!opened.count) throw new Problem("Breakout rooms are already open. Close them first.");
      const places = shareOut(here.map((s) => s.userId), o.rooms);
      await db.$transaction(Array.from({ length: o.rooms }, (_, i) => db.liveSeat.updateMany({
        where: { sessionId: c.id, userId: { in: [...places].flatMap(([u, r]) => (r === i + 1 ? [u] : [])) } }, data: { room: i + 1, handUpAt: null },
      })));
      await audit(me.id, "CLASS_ROOMS_OPEN", { sessionId: c.id, rooms: o.rooms, people: here.length });
      return { ok: true };
    }
    case "room-move": {
      needHost(); needRoom(o.room);
      const target = await db.liveSeat.findUnique({ where: key(c.id, o.userId) });
      if (!target || target.removedAt || target.waiting || !mayBePlaced(target)) throw new Problem("That person isn't in this class.");
      await db.liveSeat.update({ where: key(c.id, o.userId), data: { room: o.room } });
      return { ok: true };
    }
    case "room-visit":
      needHost(); needRoom(o.room);
      atSeat(o.visit);
      await db.liveSeat.update({ where: mine, data: { room: o.room } });
      return { ok: true };
    case "rooms-close":
      needHost();
      await db.$transaction([
        db.clubSession.update({ where: { id: c.id }, data: { breakouts: 0 } }),
        db.liveSeat.updateMany({ where: { sessionId: c.id }, data: { room: null } }),
      ]);
      await audit(me.id, "CLASS_ROOMS_CLOSE", { sessionId: c.id });
      return { ok: true };

    case "remove": {
      needHost(); needLive();
      const target = await db.liveSeat.findUnique({ where: key(c.id, o.userId) });
      if (!target || target.host) throw new Problem("Only a student can be removed.");
      await db.liveSeat.update({ where: key(c.id, o.userId), data: { removedAt: now, tracks: [], canSpeak: false, handUpAt: null, rtcSessionId: null, waiting: false, room: null } });
      await audit(me.id, "CLASS_REMOVE", { sessionId: c.id, userId: o.userId });
      // Their own page stops by itself. This also stops a page that was changed not to. They may already be gone.
      if (target.rtcSessionId) await cutOff(target.rtcSessionId).catch(() => undefined);
      return { ok: true };
    }
    case "readmit":
      needHost();
      await db.liveSeat.updateMany({ where: { sessionId: c.id, userId: o.userId, removedAt: { not: null } }, data: { removedAt: null, leftAt: now } });
      await audit(me.id, "CLASS_READMIT", { sessionId: c.id, userId: o.userId });
      return { ok: true };

    case "chat-on":
      needHost();
      await db.clubSession.update({ where: { id: c.id }, data: { chatOn: o.on } });
      return { ok: true };
    case "hide":
      needHost();
      await db.liveMessage.updateMany({ where: { id: o.id, sessionId: c.id }, data: { hiddenAt: now } });
      await audit(me.id, "CLASS_HIDE_MESSAGE", { sessionId: c.id, messageId: o.id });
      return { ok: true };

    /* Picture and sound */

    case "rtc-session": {
      atSeat(o.visit);
      const rtcSessionId = await newSession();
      await db.liveSeat.update({ where: mine, data: { rtcSessionId, tracks: [] } });
      return { sessionId: rtcSessionId };
    }
    case "publish": {
      const s = connected(o.visit);
      if (!maySend(s, o.kind, c)) throw new Problem(o.kind === "audio" ? "Raise your hand and wait until you're allowed to speak." : "Only the class's staff share video.");
      if (mediaOfLine(o.offer.sdp, o.mid) !== (o.kind === "audio" ? "audio" : "video")) throw new Problem("That request wasn't understood.");
      const name = `${o.kind}-${randomBytes(8).toString("hex")}`;
      const reply = await publishTrack(s.rtcSessionId, o.offer, o.mid, name);
      if (reply.tracks?.some((t) => t.errorCode)) throw new Problem("The video service didn't accept that. Try again.");
      // Read again, since staff may have changed this seat while the video service answered.
      const fresh = await db.liveSeat.findUniqueOrThrow({ where: mine });
      if (fresh.visit === o.visit && maySend(fresh, o.kind, c))
        await db.liveSeat.update({ where: mine, data: { tracks: [...sent(fresh).filter((t) => t.kind !== o.kind), { name, kind: o.kind }] } });
      return { answer: reply.sessionDescription };
    }
    case "pull": {
      const s = connected(o.visit);
      const people = await db.liveSeat.findMany({ where: { sessionId: c.id, rtcSessionId: { in: o.tracks.map((t) => t.sessionId) } } });
      // Only what someone in this same class is sending, and is allowed to send, right now.
      const allowed = o.tracks.filter((t) => people.some((p) => p.rtcSessionId === t.sessionId && isPresent(p) && !p.waiting && together(p, s, c) && sent(p).some((x) => x.name === t.trackName && maySend(p, x.kind, c))));
      if (!allowed.length) return { tracks: [] };
      const reply = await pullTracks(s.rtcSessionId, allowed);
      return { offer: reply.requiresImmediateRenegotiation ? reply.sessionDescription : undefined, tracks: reply.tracks ?? [] };
    }
    case "renegotiate":
      await renegotiate(connected(o.visit).rtcSessionId, o.answer);
      return { ok: true };
    case "close": {
      const s = connected(o.visit);
      if (o.kind) await db.liveSeat.update({ where: mine, data: { tracks: sent(s).filter((t) => t.kind !== o.kind) } });
      const reply = await closeTracks(s.rtcSessionId, o.mids, o.offer);
      return { answer: reply.sessionDescription };
    }
    case "layer":
      await preferLayer(connected(o.visit).rtcSessionId, o.mids, o.rid);
      return { ok: true };
  }
}

/** What the page needs to draw the class. Messages and board steps come only after the last ones it has. */
async function room(me: Me, c: ClubSession, host: boolean, after: number, drawn: number) {
  const [seats, messages, hidden, latest, board] = await Promise.all([
    db.liveSeat.findMany({ where: { sessionId: c.id }, include: { user: { select: { name: true } } }, orderBy: { joinedAt: "asc" } }),
    db.liveMessage.findMany({ where: { sessionId: c.id, id: { gt: after }, ...(host ? {} : { hiddenAt: null }) }, include: { user: { select: { name: true, role: true } } }, orderBy: { id: "desc" }, take: 100 }),
    // Taken off every screen that already shows them.
    db.liveMessage.findMany({ where: { sessionId: c.id, hiddenAt: { gt: new Date(Date.now() - 5 * 60_000) } }, select: { id: true } }),
    db.clubSession.findUniqueOrThrow({ where: { id: c.id }, select: { chatOn: true, openMic: true, breakouts: true, waitingRoom: true } }),
    // A long board arrives over a few check-ins.
    db.liveStroke.findMany({ where: { sessionId: c.id, id: { gt: drawn } }, orderBy: { id: "asc" }, take: 300, select: { id: true, step: true } }),
  ]);
  // Students see each other as they do on the leaderboard: a first name and one initial. Staff see full names.
  const named = (userId: string, name: string, staff: boolean) => (host || staff || userId === me.id ? name : publicName(name));
  const now = Date.now();
  const my = seats.find((s) => s.userId === me.id);
  const here = { room: my?.room ?? null };
  const present = seats.filter((s) => isPresent(s, now));
  return {
    status: statusOf(c), ...latest, meeting: c.staffOnly, closesAt: closesAt(c), closing: closesAt(c)!.getTime() - now < 10 * 60_000,
    me: { id: me.id, canSpeak: Boolean(my && maySend(my, "audio", latest)), handUp: Boolean(my?.handUpAt), room: here.room },
    people: present.filter((s) => !s.waiting && (host || together(s, here, latest))).map((s) => {
      // Staff see who is in which room, but hear and see only the room they are in themselves.
      const near = together(s, here, latest);
      return {
        id: s.userId, name: named(s.userId, s.user.name, s.host), host: s.host, handUpAt: s.handUpAt, canSpeak: s.canSpeak, room: s.room,
        sessionId: near ? s.rtcSessionId : null, tracks: near ? sent(s).filter((t) => maySend(s, t.kind, latest)) : [], health: host ? s.health : null,
      };
    }),
    waiting: host ? present.filter((s) => s.waiting).map((s) => ({ id: s.userId, name: s.user.name })) : [],
    removed: host ? seats.filter((s) => s.removedAt).map((s) => ({ id: s.userId, name: s.user.name })) : [],
    messages: messages.reverse().filter((m) => mayRead(m, here, latest)).map((m) => ({
      id: m.id, mine: m.userId === me.id, name: named(m.userId, m.user.name, m.user.role !== "STUDENT"), body: m.body, at: m.createdAt, hidden: Boolean(m.hiddenAt), everyRoom: m.room === 0,
    })),
    hidden: hidden.map((m) => m.id),
    board,
  };
}
