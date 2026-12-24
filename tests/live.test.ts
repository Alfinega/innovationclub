import assert from "node:assert/strict";
import { test } from "node:test";
import config from "../next.config";
import { gapSeconds, isFor, isPresent, mayRead, maySend, mediaOfLine, readOp, roomsProblem, shareOut, startProblem, statusOf, together, wasThere, type Times } from "../src/lib/live-rules";

const at = (time: string) => new Date(`2026-12-24T${time}:00Z`);
const plan: Times = { online: true, startsAt: at("12:00"), minutes: 60, startedAt: null, endedAt: null, cancelledAt: null };

test("a class is planned, live, ended or cancelled, and closes by itself an hour after its length", () => {
  assert.equal(statusOf(plan, at("12:05")), "planned");
  const live = { ...plan, startedAt: at("12:00") };
  assert.equal(statusOf(live, at("13:59")), "live");
  assert.equal(statusOf(live, at("14:00")), "ended");
  assert.equal(statusOf({ ...live, endedAt: at("12:40") }, at("12:41")), "ended");
  assert.equal(statusOf({ ...live, cancelledAt: at("11:00") }, at("12:30")), "cancelled");
});

test("a class opens from 30 minutes before to 3 hours after, and only once keys exist", () => {
  assert.equal(startProblem(plan, true, at("11:30")), null);
  assert.equal(startProblem(plan, true, at("15:00")), null);
  assert.match(startProblem(plan, true, at("11:29"))!, /too early/);
  assert.match(startProblem(plan, true, at("15:01"))!, /has passed/);
  assert.match(startProblem(plan, false, at("12:00"))!, /not switched on/);
  assert.match(startProblem({ ...plan, online: false }, true, at("12:00"))!, /isn't planned/);
  assert.match(startProblem({ ...plan, cancelledAt: at("10:00") }, true, at("12:00"))!, /cancelled/);
});

test("students never send video, and send sound only when allowed", () => {
  const shut = { openMic: false, breakouts: 0 }, kinds = ["audio", "video", "screen"] as const;
  const student = { host: false, canSpeak: false, room: null }, speaker = { ...student, canSpeak: true }, grouped = { ...student, room: 2 };
  assert.ok(!kinds.some((k) => maySend(student, k, shut)));
  for (const [who, floor] of [[speaker, shut], [student, { openMic: true, breakouts: 0 }], [grouped, { openMic: false, breakouts: 3 }]] as const)
    assert.deepEqual(kinds.map((k) => maySend(who, k, floor)), [true, false, false]);
  // Rooms being open gives nothing to someone in the main room, and a room number gives nothing once rooms are closed.
  assert.ok(!maySend(student, "audio", { openMic: false, breakouts: 3 }) && !maySend(grouped, "audio", shut));
  assert.ok(kinds.every((k) => maySend({ ...student, host: true }, k, shut)));
});

test("in breakout rooms people hear and read only their own room, and messages to every room", () => {
  const open = { openMic: false, breakouts: 2 }, shut = { openMic: false, breakouts: 0 };
  const one = { room: 1 }, two = { room: 2 }, main = { room: null };
  assert.ok(together(one, one, open) && !together(one, two, open) && !together(one, main, open) && together(one, two, shut));
  assert.ok(mayRead(one, one, open) && !mayRead(one, two, open) && !mayRead(main, one, open) && mayRead({ room: 0 }, two, open));
  assert.ok(!mayRead(one, one, shut) && mayRead(main, one, shut) && mayRead({ room: 0 }, main, shut));
});

test("people are shared out evenly, and there are never more rooms than people", () => {
  const people = Array.from({ length: 11 }, (_, i) => `p${i}`), places = [...shareOut(people, 4).values()];
  assert.equal(places.length, 11);
  assert.deepEqual([1, 2, 3, 4].map((r) => places.filter((x) => x === r).length).sort(), [2, 3, 3, 3]);
  assert.equal(roomsProblem(4, 11), null);
  for (const [r, n] of [[1, 9], [21, 90], [4, 3], [2, 0]]) assert.ok(roomsProblem(r, n));
});

test("a session is for the whole school, for some classes, or for staff only", () => {
  assert.ok(isFor({ staffOnly: false, classes: [] }, "Senior 1") && isFor({ staffOnly: false, classes: ["Senior 1"] }, "Senior 1"));
  assert.ok(!isFor({ staffOnly: false, classes: ["Senior 2"] }, "Senior 1") && !isFor({ staffOnly: true, classes: [] }, "Senior 1"));
});

test("what a line of an offer carries is read from the offer, not from the request", () => {
  const sdp = "v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=mid:0\r\na=sendonly\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\na=mid:1\r\na=sendonly\r\n";
  assert.equal(mediaOfLine(sdp, "0"), "audio");
  assert.equal(mediaOfLine(sdp, "1"), "video");
  assert.equal(mediaOfLine(sdp, "2"), null);
  assert.equal(mediaOfLine("v=0\r\n", "0"), null);
});

test("time in class counts slow check-ins but not absences", () => {
  const now = at("12:10").getTime();
  assert.equal(gapSeconds(new Date(now - 60_000), now), 60);
  assert.equal(gapSeconds(new Date(now - 120_000), now), 0);
  assert.equal(gapSeconds(new Date(now + 5000), now), 0);
  assert.ok(wasThere(1800, at("12:00"), at("13:00")) && !wasThere(1799, at("12:00"), at("13:00")) && !wasThere(0, at("12:00"), at("12:00")));
  const seat = { lastSeenAt: new Date(now - 5000), leftAt: null, removedAt: null };
  assert.ok(isPresent(seat, now) && !isPresent({ ...seat, removedAt: at("12:09") }, now) && !isPresent({ ...seat, lastSeenAt: at("12:09") }, now));
});

test("requests that aren't well formed are refused", () => {
  const offer = { type: "offer", sdp: "v=0 and more" };
  assert.deepEqual(readOp({ op: "start", extra: 1 }), { op: "start" });
  assert.ok(readOp({ op: "publish", visit: "a1", offer, mid: "0", kind: "audio" }));
  assert.deepEqual(readOp({ op: "admit" }), { op: "admit", userId: null });
  assert.deepEqual(readOp({ op: "room-move", userId: "u1", room: null }), { op: "room-move", userId: "u1", room: null });
  for (const bad of [{ op: "admit", userId: { not: "" } }, { op: "lower", userId: "" }, { op: "room-move", userId: "u1" }, { op: "room-visit", visit: "a1", room: 21 }, { op: "rooms-open", rooms: "2" }, { op: "draw", visit: "a1", step: { do: "burn" } }, { op: "beat", visit: "a1", after: 0 },
    null, "start", [], {}, { op: "constructor" }, { op: "beat", visit: "a1", after: -1 }, { op: "beat", after: 0 }, { op: "chat", visit: "a1", text: "   " },
    { op: "chat", visit: "a1", text: "x".repeat(501) }, { op: "publish", visit: "a1", offer, mid: "0", kind: "data" }, { op: "publish", visit: "a1", offer, mid: "0)|(.*", kind: "audio" },
    { op: "publish", visit: "a1", offer: { ...offer, type: "answer" }, mid: "0", kind: "audio" }, { op: "pull", visit: "a1", tracks: [] }, { op: "pull", visit: "a1", tracks: [null] },
    { op: "pull", visit: "a1", tracks: [{ sessionId: "../x", trackName: "t" }] }, { op: "allow", userId: "u1" }, { op: "hide", id: 0 }, { op: "hide", id: 2 ** 40 }])
    assert.equal(readOp(bad), null, JSON.stringify(bad));
});

test("only a live class may use the camera, the microphone and the screen", async () => {
  const rules = (await config.headers!()).flatMap((r) => r.headers.filter((h) => h.key === "Permissions-Policy").map((h) => ({ source: r.source, value: h.value })));
  assert.deepEqual(rules.map((r) => r.source), ["/:path*", "/class/:id"]);
  assert.match(rules[0].value, /camera=\(\), microphone=\(\), display-capture=\(\)/);
  assert.match(rules[1].value, /camera=\(self\), microphone=\(self\), display-capture=\(self\)/);
});
