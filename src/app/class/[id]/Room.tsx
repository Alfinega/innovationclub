"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Hand, Mic, MicOff, MonitorUp, Video, VideoOff } from "lucide-react";
import { replay, type Step } from "@/lib/board";
import type { Health, Kind } from "@/lib/live-rules";
import Board from "./Board";
import { Chat, People, Rooms, Waiting } from "./Panels";
import Signal, { Meter } from "./Signal";
import Stage, { CornerCamera, Picture, Sound, type View } from "./Stage";
import { clock, danger, plain, Refused, strong, words, type Message, type Mode, type RoomState, type Tell } from "./look";
import { LiveLink, type LinkHealth, type Post } from "./rtc";

type Look = { status: string; removed: boolean; problem: string | null; minutesIn: number | null };
/** Joined, but not let in yet. */
type Held = { status: "live"; waiting: true };

const MODES: [Mode, string, string][] = [["audio", "Sound only", "about 15 MB an hour"], ["low", "Small picture", "about 80 MB an hour"], ["normal", "Clear picture", "about 250 MB an hour"]];
// The board needs quicker check-ins than a camera, which arrives by itself.
const QUICK_BEAT = 3000, STUDENT_BEAT = 5000;
const SOUND = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const PICTURE = { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20, max: 24 } };

export default function Room({ id, host, title, when, agenda, meeting }: { id: string; host: boolean; title: string; when: string; agenda: string | null; meeting: boolean }) {
  const [look, setLook] = useState<Look | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inside, setInside] = useState(false);
  const [held, setHeld] = useState(false);
  // Set when this page must join again: it was let in from the waiting room, or it comes back after a sleep.
  const [again, setAgain] = useState(false);
  const [offline, setOffline] = useState(false);
  const [view, setView] = useState<View>("video");
  const viewPicked = useRef(false);
  // The board: the steps saved for everyone, and this person's own that are still on their way.
  const [steps, setSteps] = useState<{ id: number; step: Step }[]>([]);
  const [ahead, setAhead] = useState<Step[]>([]);
  const drawn = useRef(0);
  const drawing = useRef(0);
  const drawChain = useRef<Promise<unknown>>(Promise.resolve());
  const entering = useRef(false);
  const thing = meeting ? "meeting" : "class";
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<Mode>("low");
  const [on, setOn] = useState<Record<Kind, boolean>>({ audio: false, video: false, screen: false });
  // What this person sends, for drawing. The same tracks are in own, for the handlers.
  const [mine, setMine] = useState<Partial<Record<Kind, MediaStreamTrack>>>({});
  const [, redraw] = useState(0);
  const [health, setHealth] = useState<LinkHealth | null>(null);
  const [link, setLink] = useState<LiveLink | null>(null);
  const [lost, setLost] = useState<LiveLink | null>(null);
  const linkRef = useRef<LiveLink | null>(null);
  // What happened is said for a while. A trouble that lasts is said again at the next try.
  useEffect(() => {
    if (!inside || !note) return;
    const timer = setTimeout(() => setNote(""), 12_000);
    return () => clearTimeout(timer);
  }, [inside, note]);
  const visit = useRef("");
  const after = useRef(0);
  const own = useRef<Partial<Record<Kind, MediaStreamTrack>>>({});
  const servers = useRef<RTCIceServer[]>([]);
  const lastHealth = useRef<Health | null>(null);
  const mending = useRef(false);
  const tries = useRef(0);

  const post: Post = useCallback(async (body) => {
    const res = await fetch(`/api/class/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visit: visit.current, ...body }), cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Refused(json.error ?? "Something went wrong. Try again.", Boolean(json.gone), Boolean(json.moved), Boolean(json.away));
    return json;
  }, [id]);

  const keep = useCallback((l: LiveLink | null) => { linkRef.current = l; setLink(l); }, []);

  /* A page may use the camera and microphone only if it was opened with that right. Moving here from another
     page of the site keeps that page's rights, so then this page is opened afresh, once. */
  useEffect(() => {
    const policy = (document as Document & { featurePolicy?: { allowsFeature(name: string): boolean } }).featurePolicy;
    if (policy && !policy.allowsFeature("microphone") && sessionStorage.getItem("class-opened") !== id) {
      sessionStorage.setItem("class-opened", id);
      window.location.reload();
    } else sessionStorage.removeItem("class-opened");
  }, [id]);

  const shut = useCallback(() => {
    linkRef.current?.close();
    keep(null);
    Object.values(own.current).forEach((t) => t?.stop());
    own.current = {};
    setMine({});
    setOn({ audio: false, video: false, screen: false });
    setHealth(null);
    setInside(false);
    setHeld(false);
    setRoom(null);
  }, [keep]);

  const take = useCallback((r: RoomState | Held | { removed: true } | { status: string }) => {
    if ("removed" in r && r.removed === true) { shut(); setNote("The class's staff have removed you from this class."); setLook({ status: "live", removed: true, problem: null, minutesIn: null }); return; }
    if ("waiting" in r && r.waiting === true) return setHeld(true);
    if (!("people" in r)) { shut(); setNote(""); setLook({ status: (r as { status: string }).status, removed: false, problem: null, minutesIn: null }); return; }
    setRoom(r);
    if (r.messages.length) after.current = Math.max(after.current, ...r.messages.map((m) => m.id));
    setMessages((old) => {
      const known = new Set(old.map((m) => m.id));
      return [...old, ...r.messages.filter((m) => !known.has(m.id))].flatMap((m) => (r.hidden.includes(m.id) ? (host ? [{ ...m, hidden: true }] : []) : [m])).slice(-300);
    });
    // While own steps are on their way the saved ones wait, so that every screen has them in the same order.
    if (r.board.length && !drawing.current) {
      drawn.current = Math.max(drawn.current, r.board[r.board.length - 1].id);
      setSteps((old) => { const known = new Set(old.map((x) => x.id)); return [...old, ...r.board.filter((x) => !known.has(x.id))].sort((a, b) => a.id - b.id); });
      // Students are taken to the board when something is put on it, until they choose for themselves.
      if (!host && !viewPicked.current && r.board.some((x) => x.step.do !== "clear")) setView("board");
    }
  }, [host, shut]);

  // Before the class: ask now and then whether it has started.
  useEffect(() => {
    if (inside) return;
    let off = false;
    const ask = () => post<Look>({ op: "look" }).then((l) => { if (!off) setLook(l); }, (err) => { if (!off) setNote(words(err, "The connection is weak. Still trying.")); });
    void ask();
    const timer = setInterval(ask, 8000);
    return () => { off = true; clearInterval(timer); };
  }, [inside, post]);

  const beat = useCallback(async () => {
    if (entering.current) return;
    const mine = visit.current;
    try {
      const r = await post<RoomState | Held>({ op: "beat", after: after.current, drawn: drawn.current, health: lastHealth.current });
      if (entering.current || visit.current !== mine) return; // joined afresh meanwhile
      if (held && "people" in r) return setAgain(true);
      take(r);
      setNote((n) => (n.startsWith("The connection is weak") ? "" : n));
    } catch (err) {
      if (entering.current || visit.current !== mine) return;
      if (err instanceof Refused && err.moved) { shut(); setNote(err.message); }
      else if (err instanceof Refused && err.away) setAgain(true);
      else setNote(words(err, "The connection is weak. Still trying."));
    }
  }, [held, post, shut, take]);
  const quick = host || held || view === "board";
  useEffect(() => {
    if (!inside) return;
    const timer = setInterval(beat, quick ? QUICK_BEAT : STUDENT_BEAT);
    return () => clearInterval(timer);
  }, [beat, inside, quick]);

  // The device says when it loses and finds its network, which is sooner than any check here would notice.
  useEffect(() => {
    const gone = () => setOffline(true);
    const back = () => { setOffline(false); if (inside) void beat(); };
    window.addEventListener("offline", gone);
    window.addEventListener("online", back);
    return () => { window.removeEventListener("offline", gone); window.removeEventListener("online", back); };
  }, [beat, inside]);

  /** Puts a step on this board at once and sends it, one at a time, so an undo never overtakes the line it takes back. */
  const draw = useCallback((step: Step) => {
    drawing.current++;
    setAhead((a) => [...a, step]);
    drawChain.current = drawChain.current.then(() => post<{ id: number }>({ op: "draw", step })).then(
      ({ id: saved }) => setSteps((old) => [...old, { id: saved, step }]),
      (err) => setNote(words(err, "That didn't reach the board. Draw it again.")),
    ).then(() => { setAhead((a) => a.slice(1)); drawing.current--; });
  }, [post]);
  const board = useMemo(() => replay([...steps.map((x) => x.step), ...ahead]), [steps, ahead]);

  // Leaving the page leaves the class, and the screen stays awake while someone is in it.
  useEffect(() => {
    if (!inside) return;
    const bye = () => { navigator.sendBeacon(`/api/class/${id}`, new Blob([JSON.stringify({ op: "leave", visit: visit.current })], { type: "application/json" })); };
    window.addEventListener("pagehide", bye);
    let lock: { release(): Promise<void> } | undefined;
    const awake = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then((l) => { lock = l; }, () => undefined); };
    awake();
    document.addEventListener("visibilitychange", awake);
    return () => { window.removeEventListener("pagehide", bye); document.removeEventListener("visibilitychange", awake); void lock?.release().catch(() => undefined); };
  }, [id, inside]);
  useEffect(() => () => { linkRef.current?.close(); Object.values(own.current).forEach((t) => t?.stop()); }, []);

  /* The video link, and a new one when it drops */

  const mend = useCallback(async () => {
    if (mending.current || !linkRef.current) return;
    mending.current = true;
    let failed = false;
    linkRef.current.close(true);
    setNote("The video dropped. Connecting again.");
    try {
      await new Promise((r) => setTimeout(r, Math.min(15_000, 1000 * 2 ** tries.current++)));
      if (!linkRef.current) { mending.current = false; return; } // left meanwhile
      const l: LiveLink = new LiveLink(post, servers.current, () => redraw((n) => n + 1), () => setLost(l));
      keep(l);
      for (const kind of ["audio", "video", "screen"] as const) {
        const t = own.current[kind];
        if (t?.readyState === "live") await l.send(kind, t);
      }
      setNote("");
    } catch {
      setNote("Still connecting the video again.");
      failed = true;
    }
    mending.current = false;
    if (failed) setLost(linkRef.current); // and once more, after a longer wait
  }, [post, keep]);
  useEffect(() => { if (lost && lost === linkRef.current) void mend(); }, [lost, mend]);

  useEffect(() => {
    if (!link) return;
    const measure = async () => {
      const h = await link.health().catch(() => null);
      if (!h || linkRef.current !== link) return;
      if (h.hears || h.sees) tries.current = 0;
      lastHealth.current = { hears: h.hears, sees: h.sees, screen: h.screen, weak: h.weak, delay: h.delay, lost: h.lost, used: h.used, soundOnly: !host && mode === "audio" };
      setHealth(h);
      const still = link.stalled();
      if (still.length) await link.drops(still).catch(() => undefined);
    };
    const timer = setInterval(measure, 3000);
    return () => clearInterval(timer);
  }, [host, link, mode]);

  /* This person's own microphone, camera and screen */

  const off = useCallback(async (kind: Kind) => {
    own.current[kind]?.stop();
    delete own.current[kind];
    setMine((m) => ({ ...m, [kind]: undefined }));
    setOn((o) => ({ ...o, [kind]: false }));
    await linkRef.current?.stop(kind).catch(() => undefined);
  }, []);
  const send = async (kind: Kind, track: MediaStreamTrack) => {
    own.current[kind] = track;
    track.contentHint = kind === "screen" ? "detail" : kind === "video" ? "motion" : "speech";
    try {
      await linkRef.current?.send(kind, track);
      setMine((m) => ({ ...m, [kind]: track }));
      setOn((o) => ({ ...o, [kind]: true }));
    } catch (err) { await off(kind); throw err; }
  };
  const blocked = (kind: "microphone" | "camera") => `Your ${kind} isn't available. Allow this site to use it in your browser, then press the button again.`;

  const mic = async () => {
    // Staff mute and unmute many times, so their microphone stays connected and is only silenced.
    if (host && own.current.audio) { own.current.audio.enabled = !on.audio; setOn((o) => ({ ...o, audio: !o.audio })); return; }
    if (on.audio) return off("audio");
    try { await send("audio", (await navigator.mediaDevices.getUserMedia({ audio: SOUND })).getAudioTracks()[0]); setNote(""); }
    catch (err) { setNote(words(err, blocked("microphone"))); }
  };
  const camera = async () => {
    if (on.video) return off("video");
    try { await send("video", (await navigator.mediaDevices.getUserMedia({ video: PICTURE })).getVideoTracks()[0]); setNote(""); }
    catch (err) { setNote(words(err, blocked("camera"))); }
  };
  const canShare = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices && "getDisplayMedia" in navigator.mediaDevices);
  const share = async () => {
    if (on.screen) return off("screen");
    let track: MediaStreamTrack;
    try { [track] = (await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { max: 5 } }, audio: false })).getVideoTracks(); }
    catch { return; } // the person closed the chooser
    track.addEventListener("ended", () => void off("screen"));
    try { await send("screen", track); } catch (err) { setNote(words(err, "Your screen couldn't be shared. Try again.")); }
  };

  // A student who may no longer speak stops sending at once.
  const mayTalk = host || Boolean(room?.me.canSpeak);
  useEffect(() => {
    if (host || !room || mayTalk || !own.current.audio) return;
    void off("audio");
    setNote("Your microphone is off again. Raise your hand to speak.");
  }, [host, mayTalk, off, room]);

  /* Going in and out */

  const enter = async (start: boolean) => {
    setBusy(true); setNote(""); entering.current = true;
    try {
      if (start) await post({ op: "start" });
      const r = await post<RoomState & { visit: string; iceServers: RTCIceServer[] }>({ op: "join" });
      if ("removed" in r && (r.removed as unknown) === true) return take(r);
      visit.current = r.visit; servers.current = r.iceServers; after.current = 0; drawn.current = 0; tries.current = 0; viewPicked.current = false;
      setMessages([]); setSteps([]); setView("video");
      take(r);
      setInside(true);
      if (!("people" in r)) return; // in the waiting room
      if (typeof RTCPeerConnection === "undefined") return setNote("This browser can't show live video. Chat and raising your hand still work.");
      const l: LiveLink = new LiveLink(post, r.iceServers, () => redraw((n) => n + 1), () => setLost(l));
      keep(l);
      // Whoever joins a meeting others are in comes in quietly, like anywhere else.
      if (host && (start || !meeting)) { await mic(); await camera(); }
    } catch (err) {
      setNote(words(err, "That didn't work. Check your connection and try again."));
    } finally { entering.current = false; setAgain(false); setBusy(false); }
  };
  const rejoin = useEffectEvent(() => { shut(); void enter(false); });
  useEffect(() => {
    if (!again) return;
    const timer = setTimeout(rejoin);
    return () => clearTimeout(timer);
  }, [again]);
  const leave = () => { void post({ op: "leave" }).catch(() => undefined); shut(); setNote(`You've left the ${thing}.`); };
  const end = async () => {
    if (!window.confirm(`End the ${thing} for everyone?`)) return;
    setBusy(true);
    try { await post({ op: "end" }); shut(); setLook({ status: "ended", removed: false, problem: null, minutesIn: null }); setNote(""); }
    catch (err) { setNote(words(err, "The class didn't end. Try again.")); }
    finally { setBusy(false); }
  };
  const tell: Tell = (body) => post(body).then(beat, (err) => setNote(words(err, "That didn't work. Try again.")));

  /* What to receive */

  useEffect(() => {
    if (!link || !room) return;
    const wanted = room.people.filter((p) => p.id !== room.me.id && p.sessionId).flatMap((p) => p.tracks
      .filter((t) => t.kind === "audio" || mode !== "audio" || host)
      .map((t) => ({ sessionId: p.sessionId!, trackName: t.name, kind: t.kind, rid: t.kind === "video" ? (mode === "normal" ? "h" as const : "q" as const) : null })));
    const names = new Set(wanted.map((w) => w.trackName));
    void link.drops([...link.remote.keys()].filter((n) => !names.has(n))).catch(() => undefined);
    void link.receive(wanted).catch(() => undefined); // asked again at the next check-in
  }, [host, link, mode, room]);
  const choose = (m: Mode) => {
    setMode(m);
    try { localStorage.setItem("class-data", m); } catch { /* private window */ }
    if (m !== "audio") void linkRef.current?.layer(m === "normal" ? "h" : "q").catch(() => undefined);
  };
  useEffect(() => {
    const saved = localStorage.getItem("class-data");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice is only on this device
    if (saved === "audio" || saved === "low" || saved === "normal") setMode(saved);
  }, []);

  const dataChoice = (
    <fieldset>
      <legend className="mb-2 text-ink-muted">How much data to use</legend>
      <div className="flex flex-wrap gap-2">
        {MODES.map(([m, label, cost]) => (
          <label key={m} className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-lg border px-3 py-2 has-focus-visible:outline-2 has-focus-visible:outline-brand ${mode === m ? "border-brand bg-brand/10" : "border-edge"}`}>
            <span><input type="radio" name="data" checked={mode === m} onChange={() => choose(m)} className="mr-2 accent-brand" />{label}</span>
            <span className="text-sm text-ink-faint">{cost}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const head = (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
        <p className="text-sm text-ink-faint">{when}</p>
      </div>
      {/* A full page load, so that the right to use the camera stays on this page only. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      {!inside && <a href="/dashboard/sessions" className={plain}>Back to sessions</a>}
    </header>
  );
  const message = <p role="status" className="min-h-6 text-gold">{offline ? "You're offline. You come back in by yourself once your connection returns." : note}</p>;

  if (inside && held) {
    return (
      <>
        {head}
        <section className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
          <p className="font-medium">You&apos;re in the waiting room.</p>
          <p className="text-sm text-ink-muted">Your teacher lets you in from here. Keep this page open, and you go in by yourself.</p>
          <button type="button" onClick={leave} className={plain}>Leave</button>
        </section>
        {message}
      </>
    );
  }

  if (!inside || !room) {
    const live = look?.status === "live";
    return (
      <>
        {head}
        <section className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
          {!look ? <p>Checking the class…</p>
            : look.removed ? <p>You can&apos;t go back into this class. Ask your patron if you think this is a mistake.</p>
            : live ? <>
                <p className="font-medium">The {thing} is live now.</p>
                {!host && <p className="text-sm text-ink-muted">You join with your microphone and camera off. To speak, raise your hand and wait to be allowed.</p>}
                {!host && dataChoice}
                <button type="button" disabled={busy} onClick={() => enter(false)} className={strong}>{busy ? "Joining…" : `Join the ${thing}`}</button>
              </>
            : look.status === "cancelled" ? <p>This session was cancelled.</p>
            : <>
                <p className="font-medium">{look.status === "ended" ? `This ${thing} has ended.` : `This ${thing} hasn't started yet.`}</p>
                {look.status === "ended" && look.minutesIn !== null && <p className="text-ink-muted">You were in it for {look.minutesIn === 1 ? "1 minute" : `${look.minutesIn} minutes`}.</p>}
                {host ? (look.problem ? <p className="text-sm text-ink-muted">{look.problem}</p> : <>
                    <p className="text-sm text-ink-muted">{meeting ? "Your school's staff get" : "Everyone it's for gets"} a notice when you start. Your camera and microphone turn on, and you can turn either off.</p>
                    <button type="button" disabled={busy} onClick={() => enter(true)} className={strong}>{busy ? "Starting…" : look.status === "ended" ? "Open it again" : `Start the ${thing}`}</button>
                  </>)
                  : look.status === "planned" && <p className="text-sm text-ink-muted">Keep this page open. A Join button shows here when it starts.</p>}
              </>}
          {agenda && look?.status !== "ended" && <div className="border-t border-line pt-4"><h2 className="font-medium">What to prepare</h2><p className="whitespace-pre-line text-ink-muted">{agenda}</p></div>}
          <p className="text-sm text-ink-faint">Picture and sound are not recorded. Chat messages are kept, and your school&apos;s patron can read them.</p>
        </section>
        {message}
      </>
    );
  }

  /* In the class */

  const remote = link ? [...link.remote.values()] : [];
  const from = (name: string) => room.people.find((p) => p.tracks.some((t) => t.name === name))?.name ?? "";
  const screens = remote.filter((r) => r.kind === "screen"), cameras = remote.filter((r) => r.kind === "video");
  const ownCamera = on.video && mine.video ? { track: mine.video, trackName: "own-video" } : null;
  const main = screens[0] ?? (on.screen && mine.screen ? { track: mine.screen, trackName: "own-screen" } : cameras[0] ?? ownCamera);
  const corner = view === "board" ? (host ? ownCamera ?? cameras[0] : cameras[0]) : null;
  const shown = view === "board" ? corner : main;
  const tiles = [...screens, ...cameras].filter((r) => r !== shown).map((r) => ({ key: r.trackName, track: r.track, name: from(r.trackName), mirror: false }));
  if (ownCamera && shown?.track !== ownCamera.track) tiles.push({ key: "own", track: ownCamera.track, name: "You", mirror: true });
  const teacher = room.people.find((p) => p.host && p.sessionId) ?? room.people.find((p) => p.host);
  const where = room.me.room ? `Room ${room.me.room}` : null;
  const mates = room.people.filter((p) => p.id !== room.me.id && p.room === room.me.room).map((p) => p.name);

  return (
    <>
      {head}
      {remote.filter((r) => r.kind === "audio").map((r) => <Sound key={r.trackName} track={r.track} />)}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          {where && <p className="rounded-xl bg-brand/10 px-4 py-3">{host ? `You're visiting ${where}.` : `You're in ${where} ${mates.length ? `with ${mates.join(", ")}` : "on your own for now"}. Everyone in here may speak.`}</p>}
          <Stage view={view} tools={host} onView={(v) => { viewPicked.current = true; setView(v); }}>
            {view === "board" ? (
              <Board items={board.items} canDraw={host} canUndo={board.canUndo} canRedo={board.canRedo} onStep={draw}>
                {corner && <CornerCamera track={corner.track} mirror={corner === ownCamera} />}
              </Board>
            ) : (
              <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
                {main ? <Picture track={main.track} mirror={main.trackName === "own-video"} className={`h-full w-full ${screens[0] || on.screen ? "object-contain" : "object-cover"}`} />
                  : <p className="flex h-full items-center justify-center p-6 text-center text-white">
                    {where && !host ? `Talk with your group in ${where}. Your teacher may drop in.`
                      : mode === "audio" && !host ? "Sound only, to save data. Choose a picture below to see the class."
                      : teacher ? `${teacher.id === room.me.id ? "Your camera is" : `${teacher.name}'s camera is`} off.` : "Waiting for your teacher to come back."}
                  </p>}
              </div>
            )}
          </Stage>
          {tiles.length > 0 && <ul className="flex flex-wrap gap-2">{tiles.map((s) => <li key={s.key} className="w-36"><Picture track={s.track} mirror={s.mirror} className="aspect-video w-full rounded-lg bg-black object-cover" /><p className="truncate text-sm text-ink-faint">{s.name}</p></li>)}</ul>}
          <div className="flex flex-wrap gap-2">
            {mayTalk && <button type="button" onClick={mic} aria-pressed={on.audio} className={on.audio ? strong : plain}>{on.audio ? <Mic aria-hidden size={18} /> : <MicOff aria-hidden size={18} />}{on.audio ? "Mute" : "Unmute"}</button>}
            {host && <button type="button" onClick={camera} aria-pressed={on.video} className={on.video ? strong : plain}>{on.video ? <Video aria-hidden size={18} /> : <VideoOff aria-hidden size={18} />}{on.video ? "Turn camera off" : "Turn camera on"}</button>}
            {host && canShare && <button type="button" onClick={share} aria-pressed={on.screen} className={on.screen ? strong : plain}><MonitorUp aria-hidden size={18} />{on.screen ? "Stop sharing" : "Share screen"}</button>}
            {(!host || meeting) && <button type="button" onClick={() => tell({ op: "hand", up: !room.me.handUp })} aria-pressed={room.me.handUp} className={room.me.handUp ? strong : plain}><Hand aria-hidden size={18} />{room.me.handUp ? "Lower hand" : "Raise hand"}</button>}
            <button type="button" onClick={leave} className={`${plain} ml-auto`}>Leave</button>
            {host && <button type="button" disabled={busy} onClick={end} className={danger}>End {thing}</button>}
          </div>
          {on.audio && <Meter label="Your microphone" level={health?.mic ?? 0} />}
          {!host && !on.audio && remote.some((r) => r.kind === "audio") && <Meter label="Sound coming in" level={health?.voice ?? 0} />}
          {!host && mayTalk && !on.audio && <p className="text-sm text-good">You may speak now. Press Unmute.</p>}
          {host && room.closing && <p className="text-sm text-gold">This {thing} closes by itself at {clock(room.closesAt)}.</p>}
          {message}
          {!host && dataChoice}
          <Signal h={health} host={host} on={on} mode={mode} people={room.people} board={board.items.length > 0} connecting={link?.state !== "connected" && (on.audio || on.video || remote.length > 0 || link?.state === "connecting")} />
        </div>

        <div className="space-y-4">
          {host && <Waiting people={room.waiting} tell={tell} />}
          <People room={room} host={host} tell={tell} />
          <Chat messages={messages} host={host} open={room.chatOn} where={where ?? `the ${thing}`} post={post} done={beat} tell={tell} />
          {host && <Rooms room={room} tell={tell} />}
        </div>
      </div>
    </>
  );
}
