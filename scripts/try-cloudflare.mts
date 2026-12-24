// @ts-nocheck
// Temporary: a whole class against Cloudflare itself, run by a preview build and taken out again before release.
// Uses the preview's invented people. Prints pass or FAIL, never an address, a key or a sign-in.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { db } from "../src/lib/db";
import { newToken, sha256 } from "../src/lib/secrets";
if (process.env.VERCEL_ENV !== "preview" && !process.env.TRY_LOCAL) process.exit(0);
const need = createRequire("/tmp/try/package.json"), { chromium: pw } = need("playwright"), chromium = need("@sparticuz/chromium").default ?? need("@sparticuz/chromium");
const B = "http://localhost:3111", server = spawn("npx", ["next", "start", "-p", "3111"], { stdio: ["ignore", "pipe", "pipe"], detached: true });
for (const o of [server.stdout, server.stderr]) o.on("data", (d) => { for (const l of String(d).split("\n")) if (l.includes("[class]")) console.log("[try] server:", l.slice(0, 260)); });
let bad = 0; const ok = (t: string, c: unknown, x: unknown = "") => { if (!c) bad++; console.log(`[try] ${c ? "pass" : "FAIL"} ${t} ${c && !x ? "" : JSON.stringify(x)}`); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (t: string, f: () => Promise<unknown>, ms = 25000) => { const from = Date.now(); let v: unknown, why = ""; while (Date.now() - from < ms) { v = await f().catch((e) => { why = String(e).split("\n")[0].slice(0, 200); return null; }); if (v) return ok(t, true, `${((Date.now() - from) / 1000).toFixed(1)} s`); await wait(300); } ok(t, false, why || v); };
const title = "Cloudflare try", tokens: string[] = []; let id = "";
// Which way of closing a picture lets it come back: told "inactive", or stopped as the documentation shows.
async function closing() {
  const app = process.env.CF_REALTIME_APP_ID?.trim(), token = process.env.CF_REALTIME_APP_TOKEN?.trim();
  const cf = async (method: string, path: string, body?: unknown) => { const r = await fetch(`https://rtc.live.cloudflare.com/v1/apps/${app}${path}`, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
  const b = await pw.launch({ executablePath: await chromium.executablePath(), headless: true, args: ["--no-sandbox", "--headless=new", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--auto-select-desktop-capture-source=Entire screen", "--auto-accept-this-tab-capture", "--autoplay-policy=no-user-gesture-required"] });
  for (const how of ["inactive", "stop"]) {
    const g = await (await b.newContext({ permissions: ["camera", "microphone"] })).newPage(); await g.goto(B + "/login"); await g.exposeFunction("cf", cf);
    const out = await g.evaluate(`(async () => {
      const how = ${JSON.stringify(how)}, log = [], brief = (r) => r.status + (r.errorCode ? " " + r.errorCode : "") + (r.sessionDescription ? " " + r.sessionDescription.type : " none") + " " + (r.tracks || []).map((t) => t.mid + ":" + (t.errorCode || "ok")).join();
      const cv = document.createElement("canvas"); cv.width = 640; cv.height = 360; const cx = cv.getContext("2d"); let k = 0; setInterval(() => { cx.fillStyle = "hsl(" + (k * 7) % 360 + " 80% 50%)"; cx.fillRect((k * 13) % 600, (k * 7) % 320, 90, 60); k++; }, 50);
      const ac = new AudioContext(), osc = ac.createOscillator(), dest = ac.createMediaStreamDestination(); osc.connect(dest); osc.start(); const media = new MediaStream([cv.captureStream(15).getVideoTracks()[0], dest.stream.getAudioTracks()[0]]);
      const make = async () => ({ pc: new RTCPeerConnection({ bundlePolicy: "max-bundle", iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }] }), id: (await cf("POST", "/sessions/new")).sessionId });
      const T = await make(), S = await make();
      const offer = async (x) => { await x.pc.setLocalDescription(await x.pc.createOffer()); return { type: "offer", sdp: x.pc.localDescription.sdp }; };
      const publish = async (name, track, enc) => { const l = T.pc.addTransceiver(track, { direction: "sendonly", sendEncodings: enc }); const o = await offer(T); const r = await cf("POST", "/sessions/" + T.id + "/tracks/new", { sessionDescription: o, tracks: [{ location: "local", mid: l.mid, trackName: name }] }); log.push("publish " + name + " " + brief(r)); if (r.sessionDescription) await T.pc.setRemoteDescription(r.sessionDescription); return l; };
      const two = () => [{ rid: "q", scaleResolutionDownBy: 2, maxBitrate: 120000 }, { rid: "h", maxBitrate: 450000 }];
      const pull = async (name, rid) => { const r = await cf("POST", "/sessions/" + S.id + "/tracks/new", { tracks: [{ location: "remote", sessionId: T.id, trackName: name, ...(rid ? { simulcast: { preferredRid: rid, priorityOrdering: "asciibetical", ridNotAvailable: "asciibetical" } } : {}) }] }); log.push("pull " + name + " " + brief(r)); const mid = r.tracks && r.tracks[0].mid; if (!r.sessionDescription) return null; await S.pc.setRemoteDescription(r.sessionDescription); const l = S.pc.getTransceivers().find((x) => x.mid === mid); if (l) l.direction = "recvonly"; const a = await S.pc.createAnswer(); await S.pc.setLocalDescription(a); const n = await cf("PUT", "/sessions/" + S.id + "/renegotiate", { sessionDescription: { type: "answer", sdp: a.sdp } }); if (n.status !== 200) log.push("renegotiate " + n.status + " " + (n.errorDescription || "")); return l; };
      const close = async (x, ls, who) => { const mids = ls.map((l) => l.mid); for (const l of ls) { if (how === "stop") l.stop(); else l.direction = "inactive"; } const o = await offer(x); const r = await cf("PUT", "/sessions/" + x.id + "/tracks/close", { tracks: mids.map((mid) => ({ mid })), sessionDescription: o, force: false }); log.push(who + " close " + brief(r) + " " + (r.errorDescription || "")); if (r.sessionDescription) await x.pc.setRemoteDescription(r.sessionDescription); else await x.pc.setLocalDescription({ type: "rollback" }); }; const guard = (p, w) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("no end after 12 s " + w)), 12000))]);
      const flows = async (what, l) => { if (!l) return log.push(what + ": no line"); const bytes = async () => { let n = 0; (await S.pc.getStats()).forEach((x) => { if (x.type === "inbound-rtp" && x.mid === l.mid) n += x.bytesReceived; }); return n; }; await new Promise((r) => setTimeout(r, 3000)); const a = await bytes(); await new Promise((r) => setTimeout(r, 2000)); const z = await bytes(); log.push(what + ": " + (z > a ? "flows" : "NOTHING") + " " + (z - a)); };
      const step = async (f) => { try { return await guard(f(), T.pc.signalingState + " " + S.pc.signalingState); } catch (e) { log.push("threw " + String(e).slice(0, 200)); } };
      const cam = () => media.getVideoTracks()[0].clone();
      let a = await step(() => publish("a1", media.getAudioTracks()[0])), v = await step(() => publish("v1", cam(), two())); await new Promise((r) => setTimeout(r, 1500));
      let ra = await step(() => pull("a1")), rv = await step(() => pull("v1", "q")); await flows("sound", ra); await flows("picture", rv);
      await step(() => close(S, [rv], "student")); rv = await step(() => pull("v1", "h")); await flows("picture after the student's own close", rv);
      await step(() => close(S, [ra, rv], "student all")); ra = await step(() => pull("a1")); rv = await step(() => pull("v1", "q")); await flows("sound after closing all", ra); await flows("picture after closing all", rv);
      await v.sender.replaceTrack(null); await step(() => close(T, [v], "teacher")); v = await step(() => publish("v2", cam(), two())); await new Promise((r) => setTimeout(r, 1500));
      await step(() => close(S, [rv], "student")); rv = await step(() => pull("v2", "q")); await flows("picture after the teacher's off and on", rv);
      log.push("states " + T.pc.signalingState + " " + T.pc.connectionState + " " + S.pc.signalingState + " " + S.pc.connectionState); return log;
    })()`).catch((e: unknown) => ["stopped " + String(e).slice(0, 300)]);
    for (const l of out) console.log(`[try] ${how}: ${l}`);
  }
  await b.close();
}
async function main() {
  const who = async (username: string) => (await db.user.findFirstOrThrow({ where: { username } }));
  const patron = await who("demo.patron");
  id = (await db.clubSession.create({ data: { title, startsAt: new Date(), minutes: 60, online: true, schoolId: patron.schoolId! } })).id;
  for (let i = 0; i < 40; i++) { if (await fetch(B + "/login").then((r) => r.ok, () => false)) break; await wait(500); }
  const person = async (username: string, relay = false) => {
    const b = await pw.launch({ executablePath: await chromium.executablePath(), headless: true, args: ["--no-sandbox", "--headless=new", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--auto-select-desktop-capture-source=Entire screen", "--auto-accept-this-tab-capture", "--autoplay-policy=no-user-gesture-required"] });
    const c = await b.newContext({ viewport: { width: relay ? 390 : 1280, height: 844 }, permissions: ["camera", "microphone"] });
    const token = newToken(); tokens.push(sha256(token)); await db.authSession.create({ data: { id: sha256(token), userId: (await who(username)).id, expiresAt: new Date(Date.now() + 600_000) } });
    await c.addCookies([{ name: "ic_session", value: token, url: B, httpOnly: true }]);
    await c.addInitScript((only: boolean) => { const R = window.RTCPeerConnection, all: RTCPeerConnection[] = []; Object.assign(window, { all });
      window.RTCPeerConnection = class extends R { constructor(o: RTCConfiguration = {}) { if (only) o = { ...o, iceTransportPolicy: "relay", iceServers: (o.iceServers ?? []).map((s) => ({ ...s, urls: [s.urls].flat().filter((u) => u.startsWith("turns:") && u.includes("443")) })).filter((s) => s.urls.length) }; super(o); all.push(this); } }; }, relay);
    const g = await c.newPage(); g.on("response", async (r) => { if (!r.url().includes("/api/class/")) return; const op = r.request().postDataJSON()?.op; if (["publish", "close", "pull", "renegotiate"].includes(op)) { const j = await r.json().catch(() => ({})); console.log("[try] api", username, op, r.status(), j.error ?? "", j.answer ? "answer" : j.offer ? "offer" : "", (j.tracks ?? []).map((t) => t.mid + ":" + (t.errorCode ?? "ok")).join()); } }); g.on("dialog", (d: { accept(): void }) => d.accept()); await g.goto(`${B}/class/${id}`); return g;
  };
  // Written as text, because the tool that runs this file adds helpers the page doesn't have.
  const moves = (g) => g.evaluate(`(async () => { const v = [...document.querySelectorAll("video")], a = v.map((x) => x.getVideoPlaybackQuality().totalVideoFrames); await new Promise((r) => setTimeout(r, 2000)); return v.some((x, i) => x.videoWidth > 0 && x.getVideoPlaybackQuality().totalVideoFrames - a[i] > 5); })()`);
  const sizes = (g) => g.evaluate(`[...document.querySelectorAll("video")].map((x) => x.videoWidth + "x" + x.videoHeight)`);
  const lines = (g) => g.evaluate(`(async () => { const out = []; for (const pc of window.all) { if (pc.connectionState === "closed") continue; const s = [...(await pc.getStats()).values()]; out.push(pc.connectionState + " " + pc.signalingState); for (const t of pc.getTransceivers()) { const r = s.filter((x) => /bound-rtp$/.test(x.type) && !x.type.startsWith("remote") && x.mid === t.mid).map((x) => [x.type.slice(0, 3), x.rid, x.bytesSent ?? x.bytesReceived, x.framesDecoded ?? x.framesEncoded, x.active, x.qualityLimitationReason, x.pliCount].join(",")); out.push([t.mid, t.receiver.track.kind, t.direction, t.currentDirection, t.receiver.track.readyState, t.receiver.track.muted, r.join("|")].join(" ")); } } return { out, videos: [...document.querySelectorAll("video")].map((v) => [v.videoWidth, v.readyState, v.paused, v.srcObject && v.srcObject.getTracks().map((t) => t.readyState + t.muted).join()].join(" ")), says: document.querySelector("main").innerText.slice(0, 200) }; })()`);
  const loud = (g: any) => g.evaluate(async () => { const t = [...document.querySelectorAll("audio")].map((a) => (a.srcObject as MediaStream)?.getAudioTracks()[0]).filter(Boolean); const c = new AudioContext(); let m = 0; const as = t.map((x) => { const a = c.createAnalyser(); c.createMediaStreamSource(new MediaStream([x])).connect(a); return a; }); for (let i = 0; i < 60; i++) { for (const a of as) { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); m = Math.max(m, ...d.map(Math.abs)); } await new Promise((r) => setTimeout(r, 50)); } return m > 0.01; });
  const path = (g: any) => g.evaluate(async () => { const out: string[] = []; for (const pc of (window as any).all) { if (pc.connectionState !== "connected") continue; const s = await pc.getStats(); s.forEach((x: any) => { if (x.type === "transport" && x.selectedCandidatePairId) { const p = s.get(x.selectedCandidatePairId), l = s.get(p.localCandidateId); out.push(`${l.candidateType} ${l.relayProtocol ?? l.protocol}, ${Math.round((p.currentRoundTripTime ?? 0) * 1000)} ms`); } }); } return out; });
  const press = (g: any, name: string | RegExp) => g.getByRole("button", { name, exact: typeof name === "string" }).first().click();
  const teacher = await person("demo.patron"); await press(teacher, "Start the class");
  await until("the teacher's camera goes out", () => teacher.getByRole("button", { name: "Turn camera off" }).isVisible());
  const near = await person("amina.demo"), far = await person("brian.sample", true); await press(near, "Join the class"); await press(far, "Join the class");
  await until("a student sees the picture move", () => moves(near)); await until("a student who can only use the relay over port 443 sees it too", () => moves(far), 40000);
  ok("the first hears the teacher", await loud(near)); ok("the second hears the teacher", await loud(far));
  await until("both are reported as seeing and hearing", async () => ((await teacher.innerText("main")).match(/Sees and hears the class/g) ?? []).length === 2);
  console.log("[try] ways:", JSON.stringify([await path(teacher), await path(near), await path(far)]));
  console.log("[try] pictures:", JSON.stringify([await sizes(near), await sizes(far)]));
  await press(far, "Raise hand"); await until("the hand is seen", async () => /has a hand up/.test(await teacher.innerText("main"))); await press(teacher, /^Let speak Brian/);
  await until("the student may speak", () => far.getByRole("button", { name: "Unmute" }).isVisible()); await press(far, "Unmute");
  await until("the teacher hears the student", async () => (await teacher.locator("audio").count()) > 0 && loud(teacher)); await until("and so does the other student", async () => (await near.locator("audio").count()) === 2);
  await press(teacher, "Turn camera off"); await until("camera off reaches students", async () => /camera is off/.test(await near.innerText("main"))); await press(teacher, "Turn camera on"); console.log("[try] just after:", JSON.stringify([await lines(teacher), await lines(near)])); await until("and it comes back", () => moves(near)); console.log("[try] later:", JSON.stringify([await lines(teacher), await lines(near)])); await until("also over the relay", () => moves(far));
  if (await press(teacher, "Share screen").then(() => wait(3000)).then(() => teacher.getByRole("button", { name: "Stop sharing" }).isVisible()).catch(() => false)) { await until("the screen arrives too", async () => (await near.locator("video").count()) === 2); await press(teacher, "Stop sharing"); await until("and goes", async () => (await near.locator("video").count()) === 1); await press(teacher, "Share screen"); await until("and comes again", async () => (await near.locator("video").count()) === 2); await press(teacher, "Stop sharing"); } else console.log("[try] no screen to share here");
  await press(teacher, /^Mute Brian/); await until("staff mute the student", async () => (await near.locator("audio").count()) === 1);
  await press(far, "Raise hand"); await until("the hand is up again", async () => /has a hand up/.test(await teacher.innerText("main"))); await press(teacher, /^Let speak Brian/); await until("allowed again", () => far.getByRole("button", { name: "Unmute" }).isVisible()); await press(far, "Unmute"); await until("and heard again", async () => (await near.locator("audio").count()) === 2 && loud(teacher));
  await near.getByText("Sound only").click(); await until("sound only drops the picture", async () => !(await near.locator("video").count())); await near.getByText("Small picture").click(); await until("and it comes back too", () => moves(near));
  await near.getByText("Clear picture").click(); await until("the clear picture is bigger", async () => (await sizes(near)).some((x) => parseInt(x) >= 640));
  const ask = (g, body) => g.evaluate(`fetch("/api/class/${id}", { method: "POST", headers: { "content-type": "application/json" }, body: ${JSON.stringify(JSON.stringify(body))} }).then((r) => r.status)`);
  ok("breakout rooms open", (await ask(teacher, { op: "rooms-open", rooms: 2 })) === 200); await until("the picture stops inside a room", async () => !(await near.locator("video").count()) || !(await moves(near)));
  ok("breakout rooms close", (await ask(teacher, { op: "rooms-close" })) === 200); await until("everyone sees the teacher again", () => moves(near)); await until("over the relay as well", () => moves(far)); ok("and hears them", await loud(near));
  await near.reload(); await press(near, /^Join/); await until("a student who reloads is back in", () => moves(near));
  await press(teacher, /^End/); await until("the class ends for students", async () => /ended/i.test(await near.innerText("main")));
}
const late = setTimeout(() => { console.log("[try] out of time"); void done(); }, 330_000);
async function done() {
  clearTimeout(late);
  if (id) await db.clubSession.delete({ where: { id } }).catch(() => console.log("[try] class not deleted"));
  await db.notification.deleteMany({ where: { title: { contains: title } } }).catch(() => {}); await db.authSession.deleteMany({ where: { id: { in: tokens } } });
  console.log(`[try] finished, ${bad} failed`); try { process.kill(-server.pid!); } catch {} process.exit(0);
}
main().catch((e) => { bad++; console.log("[try] stopped:", String(e).slice(0, 500)); }).finally(done);
