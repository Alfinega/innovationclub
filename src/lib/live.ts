import "server-only";
import { randomBytes } from "node:crypto";
import type { ClubSession, LiveSeat, Prisma } from "@prisma/client";
import { audit, notify, Problem } from "./actions";
import { isStaff, mayUseSchool, type Me } from "./auth";
import { db } from "./db";
import { closesAt, gapSeconds, isLive, isPresent, maySend, mediaOfLine, startProblem, statusOf, wasThere, type Op, type Sent } from "./live-rules";
import { cutOff, closeTracks, iceServers, newSession, preferLayer, publishTrack, pullTracks, realtimeReady, renegotiate } from "./realtime";
import { publicName } from "./rules";

/** Staff run the classes of their own school, and an admin any. Active students of the school may join. Nobody else may even look. */
export function placeIn(me: Me, session: { schoolId: string }): "host" | "student" | null {
  if (isStaff(me)) return mayUseSchool(me, session.schoolId) ? "host" : null;
  return me.student?.status === "ACTIVE" && me.student.schoolId === session.schoolId ? "student" : null;
}

/** The person has since joined on another screen, which now speaks for them. */
export class Moved extends Problem {}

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
    if (!seat || seat.leftAt) throw new Problem("Join the class first.");
    if (seat.visit !== visit) throw new Moved("You joined this class on another screen, so this one has stopped.");
    return seat;
  };
  const connected = (visit: string) => {
    const s = atSeat(visit);
    if (!s.rtcSessionId) throw new Problem("The video isn't connected yet.");
    return { ...s, rtcSessionId: s.rtcSessionId };
  };

  switch (o.op) {
    case "look":
      return { status: statusOf(c, now), startsAt: c.startsAt, removed: Boolean(seat?.removedAt), problem: host ? startProblem(c, realtimeReady(), now) : null };

    case "start": {
      needHost();
      if (isLive(c, now)) return { ok: true };
      const problem = startProblem(c, realtimeReady(), now);
      if (problem) throw new Problem(problem);
      // The start time is part of the condition, so two people pressing Start together open one class and send one notice.
      const opened = await db.clubSession.updateMany({ where: { id: c.id, startedAt: c.startedAt, endedAt: c.endedAt }, data: { startedAt: now, endedAt: null } });
      if (opened.count) {
        await audit(me.id, "CLASS_START", { sessionId: c.id });
        if (!c.startedAt) {
          const students = await db.student.findMany({ where: { schoolId: c.schoolId, status: "ACTIVE" }, select: { userId: true } });
          await notify(students.map((s) => s.userId), `Live now: ${c.title}`, "/dashboard/sessions", "Your class has started. Open Sessions to join.");
        }
      }
      return { ok: true };
    }

    case "end": {
      needHost();
      if (!isLive(c, now)) return { ok: true };
      const ended = await db.clubSession.updateMany({ where: { id: c.id, endedAt: null }, data: { endedAt: now } });
      if (!ended.count) return { ok: true };
      const seats = await db.liveSeat.findMany({ where: { sessionId: c.id, host: false }, include: { user: { select: { student: { select: { id: true } } } } } });
      const marks = seats.flatMap((s) => (s.user.student && wasThere(s.secondsIn, c.startedAt!, now) ? [{ sessionId: c.id, studentId: s.user.student.id, status: "PRESENT" as const }] : []));
      // Marks that staff made by hand are never changed.
      if (marks.length) await db.attendance.createMany({ data: marks, skipDuplicates: true });
      await db.liveSeat.updateMany({ where: { sessionId: c.id }, data: { tracks: [], handUpAt: null, canSpeak: false } });
      await audit(me.id, "CLASS_END", { sessionId: c.id, present: marks.length });
      return { ok: true };
    }

    case "join": {
      needLive();
      const visit = randomBytes(12).toString("hex");
      const fresh = { visit, host, leftAt: null, lastSeenAt: now, rtcSessionId: null, tracks: [], handUpAt: null };
      await db.liveSeat.upsert({ where: mine, create: { sessionId: c.id, userId: me.id, ...fresh }, update: fresh });
      return { visit, iceServers: await iceServers((closesAt(c)!.getTime() - now.getTime()) / 1000), ...(await room(me, c, host, 0)) };
    }

    case "beat": {
      if (!isLive(c, now)) return { status: statusOf(c, now) };
      const s = atSeat(o.visit);
      // The last check-in is part of the condition, so the same seconds are never counted twice.
      await db.liveSeat.updateMany({
        where: { sessionId: c.id, userId: me.id, lastSeenAt: s.lastSeenAt },
        data: { lastSeenAt: now, secondsIn: { increment: gapSeconds(s.lastSeenAt, now.getTime()) }, ...(o.health && { health: o.health }) },
      });
      return room(me, c, host, o.after);
    }

    case "leave":
      if (seat && !seat.leftAt && seat.visit === o.visit)
        await db.liveSeat.update({ where: mine, data: { leftAt: now, tracks: [], handUpAt: null, secondsIn: { increment: isLive(c, now) ? gapSeconds(seat.lastSeenAt, now.getTime()) : 0 } } });
      return { ok: true };

    case "hand":
      atSeat(o.visit);
      await db.liveSeat.update({ where: mine, data: { handUpAt: o.up ? now : null } });
      return { ok: true };

    case "chat": {
      atSeat(o.visit);
      if (!c.chatOn && !host) throw new Problem("The chat is paused.");
      const last = await db.liveMessage.findFirst({ where: { sessionId: c.id, userId: me.id }, orderBy: { id: "desc" } });
      if (last && now.getTime() - last.createdAt.getTime() < 1500) throw new Problem("Wait a moment before you send another message.");
      await db.liveMessage.create({ data: { sessionId: c.id, userId: me.id, body: o.text } });
      return { ok: true };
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
      await db.liveSeat.updateMany({ where: { sessionId: c.id, userId: o.userId }, data: { handUpAt: null } });
      return { ok: true };

    case "remove": {
      needHost(); needLive();
      const target = await db.liveSeat.findUnique({ where: key(c.id, o.userId) });
      if (!target || target.host) throw new Problem("Only a student can be removed.");
      await db.liveSeat.update({ where: key(c.id, o.userId), data: { removedAt: now, tracks: [], canSpeak: false, handUpAt: null, rtcSessionId: null } });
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
      if (!maySend(s, o.kind)) throw new Problem(o.kind === "audio" ? "Raise your hand and wait until you're allowed to speak." : "Only the class's staff share video.");
      if (mediaOfLine(o.offer.sdp, o.mid) !== (o.kind === "audio" ? "audio" : "video")) throw new Problem("That request wasn't understood.");
      const name = `${o.kind}-${randomBytes(8).toString("hex")}`;
      const reply = await publishTrack(s.rtcSessionId, o.offer, o.mid, name);
      if (reply.tracks?.some((t) => t.errorCode)) throw new Problem("The video service didn't accept that. Try again.");
      // Read again, since staff may have changed this seat while the video service answered.
      const fresh = await db.liveSeat.findUniqueOrThrow({ where: mine });
      if (fresh.visit === o.visit && maySend(fresh, o.kind))
        await db.liveSeat.update({ where: mine, data: { tracks: [...sent(fresh).filter((t) => t.kind !== o.kind), { name, kind: o.kind }] } });
      return { answer: reply.sessionDescription };
    }
    case "pull": {
      const s = connected(o.visit);
      const people = await db.liveSeat.findMany({ where: { sessionId: c.id, rtcSessionId: { in: o.tracks.map((t) => t.sessionId) } } });
      // Only what someone in this same class is sending, and is allowed to send, right now.
      const allowed = o.tracks.filter((t) => people.some((p) => p.rtcSessionId === t.sessionId && isPresent(p) && sent(p).some((x) => x.name === t.trackName && maySend(p, x.kind))));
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

/** What the page needs to draw the class. Messages come only after the last one it has. */
async function room(me: Me, c: ClubSession, host: boolean, after: number) {
  const [seats, messages, hidden, latest] = await Promise.all([
    db.liveSeat.findMany({ where: { sessionId: c.id }, include: { user: { select: { name: true } } }, orderBy: { joinedAt: "asc" } }),
    db.liveMessage.findMany({ where: { sessionId: c.id, id: { gt: after }, ...(host ? {} : { hiddenAt: null }) }, include: { user: { select: { name: true, role: true } } }, orderBy: { id: "desc" }, take: 100 }),
    // Taken off every screen that already shows them.
    db.liveMessage.findMany({ where: { sessionId: c.id, hiddenAt: { gt: new Date(Date.now() - 5 * 60_000) } }, select: { id: true } }),
    db.clubSession.findUniqueOrThrow({ where: { id: c.id }, select: { chatOn: true } }),
  ]);
  // Students see each other as they do on the leaderboard: a first name and one initial. Staff see full names.
  const named = (userId: string, name: string, staff: boolean) => (host || staff || userId === me.id ? name : publicName(name));
  const now = Date.now();
  const my = seats.find((s) => s.userId === me.id);
  return {
    status: statusOf(c), chatOn: latest.chatOn, closesAt: closesAt(c), closing: closesAt(c)!.getTime() - now < 10 * 60_000,
    me: { id: me.id, canSpeak: Boolean(my && maySend(my, "audio")), handUp: Boolean(my?.handUpAt) },
    people: seats.filter((s) => isPresent(s, now)).map((s) => ({
      id: s.userId, name: named(s.userId, s.user.name, s.host), host: s.host, handUpAt: s.handUpAt, canSpeak: s.canSpeak, sessionId: s.rtcSessionId,
      tracks: sent(s).filter((t) => maySend(s, t.kind)), health: host ? s.health : null,
    })),
    removed: host ? seats.filter((s) => s.removedAt).map((s) => ({ id: s.userId, name: s.user.name })) : [],
    messages: messages.reverse().map((m) => ({ id: m.id, mine: m.userId === me.id, name: named(m.userId, m.user.name, m.user.role !== "STUDENT"), body: m.body, at: m.createdAt, hidden: Boolean(m.hiddenAt) })),
    hidden: hidden.map((m) => m.id),
  };
}
