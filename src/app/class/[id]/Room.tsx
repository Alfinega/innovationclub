"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Hand, Maximize, Mic, MicOff, MonitorUp, Video, VideoOff } from "lucide-react";
import type { Health, Kind } from "@/lib/live-rules";
import { LiveLink, type LinkHealth, type Post } from "./rtc";

type Person = { id: string; name: string; host: boolean; handUpAt: string | null; canSpeak: boolean; sessionId: string | null; tracks: { name: string; kind: Kind }[]; health: Health | null };
type Message = { id: number; mine: boolean; name: string; body: string; at: string; hidden: boolean };
type RoomState = {
  status: string; chatOn: boolean; closesAt: string; closing: boolean; me: { id: string; canSpeak: boolean; handUp: boolean };
  people: Person[]; removed: { id: string; name: string }[]; messages: Message[]; hidden: number[];
};
type Mode = "audio" | "low" | "normal";
type Look = { status: string; removed: boolean; problem: string | null };

const MODES: [Mode, string, string][] = [["audio", "Sound only", "about 15 MB an hour"], ["low", "Small picture", "about 80 MB an hour"], ["normal", "Clear picture", "about 250 MB an hour"]];
const STAFF_BEAT = 3000, STUDENT_BEAT = 5000;
const SOUND = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const PICTURE = { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 20, max: 24 } };

class Refused extends Error {
  constructor(message: string, readonly gone: boolean, readonly moved: boolean) { super(message); }
}
const words = (err: unknown, other: string) => (err instanceof Refused ? err.message : other);

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50";
const plain = `${button} border-line bg-surface text-ink hover:border-ink-faint`;
const strong = `${button} border-brand bg-brand text-white hover:bg-brand-dim`;
const danger = `${button} border-bad/50 text-bad hover:bg-bad/10`;

export default function Room({ id, host, title, when }: { id: string; host: boolean; title: string; when: string }) {
  const [look, setLook] = useState<Look | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inside, setInside] = useState(false);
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
    if (!res.ok) throw new Refused(json.error ?? "Something went wrong. Try again.", Boolean(json.gone), Boolean(json.moved));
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
    setRoom(null);
  }, [keep]);

  const take = useCallback((r: RoomState | { removed: true } | { status: string }) => {
    if ("removed" in r && r.removed === true) { shut(); setNote("The class's staff have removed you from this class."); setLook({ status: "live", removed: true, problem: null }); return; }
    if (!("people" in r)) { shut(); setNote(""); setLook({ status: (r as { status: string }).status, removed: false, problem: null }); return; }
    setRoom(r);
    if (r.messages.length) after.current = Math.max(after.current, ...r.messages.map((m) => m.id));
    setMessages((old) => {
      const known = new Set(old.map((m) => m.id));
      return [...old, ...r.messages.filter((m) => !known.has(m.id))].flatMap((m) => (r.hidden.includes(m.id) ? (host ? [{ ...m, hidden: true }] : []) : [m])).slice(-300);
    });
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
    try {
      take(await post<RoomState>({ op: "beat", after: after.current, health: lastHealth.current }));
      setNote((n) => (n.startsWith("The connection is weak") ? "" : n));
    } catch (err) {
      if (err instanceof Refused && err.moved) { shut(); setNote(err.message); }
      else setNote(words(err, "The connection is weak. Still trying."));
    }
  }, [post, shut, take]);
  useEffect(() => {
    if (!inside) return;
    const timer = setInterval(beat, host ? STAFF_BEAT : STUDENT_BEAT);
    return () => clearInterval(timer);
  }, [beat, host, inside]);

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
      lastHealth.current = { hears: h.hears, sees: h.sees, weak: h.weak };
      setHealth(h);
      const still = link.stalled();
      if (still.length) await link.drops(still).catch(() => undefined);
    };
    const timer = setInterval(measure, 3000);
    return () => clearInterval(timer);
  }, [link]);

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
    setNote("Your microphone has been turned off by the class's staff.");
  }, [host, mayTalk, off, room]);

  /* Going in and out */

  const enter = async (start: boolean) => {
    setBusy(true); setNote("");
    try {
      if (start) await post({ op: "start" });
      const r = await post<RoomState & { visit: string; iceServers: RTCIceServer[] }>({ op: "join" });
      if ("removed" in r && (r.removed as unknown) === true) return take(r);
      visit.current = r.visit; servers.current = r.iceServers; after.current = 0; tries.current = 0;
      setMessages([]);
      take(r);
      setInside(true);
      if (typeof RTCPeerConnection === "undefined") return setNote("This browser can't show live video. Chat and raising your hand still work.");
      const l: LiveLink = new LiveLink(post, r.iceServers, () => redraw((n) => n + 1), () => setLost(l));
      keep(l);
      if (host) { await mic(); await camera(); }
    } catch (err) {
      setNote(words(err, "That didn't work. Check your connection and try again."));
    } finally { setBusy(false); }
  };
  const leave = () => { void post({ op: "leave" }).catch(() => undefined); shut(); setNote("You've left the class."); };
  const end = async () => {
    if (!window.confirm("End the class for everyone?")) return;
    setBusy(true);
    try { await post({ op: "end" }); shut(); setLook({ status: "ended", removed: false, problem: null }); setNote(""); }
    catch (err) { setNote(words(err, "The class didn't end. Try again.")); }
    finally { setBusy(false); }
  };
  const tell = (body: Record<string, unknown>) => post(body).then(beat, (err) => setNote(words(err, "That didn't work. Try again.")));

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
      <legend className="mb-2 text-sm text-ink-muted">How much data to use</legend>
      <div className="flex flex-wrap gap-2">
        {MODES.map(([m, label, cost]) => (
          <label key={m} className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-lg border px-3 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-brand ${mode === m ? "border-brand bg-brand/10" : "border-line"}`}>
            <span><input type="radio" name="data" checked={mode === m} onChange={() => choose(m)} className="mr-2 accent-brand" />{label}</span>
            <span className="text-xs text-ink-faint">{cost}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const head = (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="font-display text-xl font-bold sm:text-2xl">{title}</h1>
        <p className="text-sm text-ink-faint">{when}</p>
      </div>
      {/* A full page load, so that the right to use the camera stays on this page only. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      {!inside && <a href="/dashboard/sessions" className={plain}>Back to sessions</a>}
    </header>
  );
  const message = <p role="status" className="min-h-6 text-sm text-gold">{note}</p>;

  if (!inside || !room) {
    const live = look?.status === "live";
    return (
      <>
        {head}
        <section className="max-w-2xl space-y-4 rounded-xl border border-line bg-surface p-5">
          {!look ? <p>Checking the class…</p>
            : look.removed ? <p>You can&apos;t go back into this class. Ask your patron if you think this is a mistake.</p>
            : live ? <>
                <p className="font-medium">The class is live now.</p>
                {!host && <p className="text-sm text-ink-muted">You join with your microphone and camera off. To speak, raise your hand and wait to be allowed.</p>}
                {!host && dataChoice}
                <button type="button" disabled={busy} onClick={() => enter(false)} className={strong}>{busy ? "Joining…" : "Join the class"}</button>
              </>
            : look.status === "cancelled" ? <p>This session was cancelled.</p>
            : <>
                <p className="font-medium">{look.status === "ended" ? "This class has ended." : "This class hasn't started yet."}</p>
                {host ? (look.problem ? <p className="text-sm text-ink-muted">{look.problem}</p> : <>
                    <p className="text-sm text-ink-muted">Your students get a notice when you start. Your camera and microphone turn on, and you can turn either off.</p>
                    <button type="button" disabled={busy} onClick={() => enter(true)} className={strong}>{busy ? "Starting…" : look.status === "ended" ? "Open it again" : "Start the class"}</button>
                  </>)
                  : look.status === "planned" && <p className="text-sm text-ink-muted">Keep this page open. A Join button shows here when it starts.</p>}
              </>}
          <p className="text-xs text-ink-faint">Picture and sound are not recorded. Chat messages are kept, and your school&apos;s patron can read them.</p>
        </section>
        {message}
      </>
    );
  }

  /* In the class */

  const remote = link ? [...link.remote.values()] : [];
  const from = (name: string) => room.people.find((p) => p.tracks.some((t) => t.name === name))?.name ?? "";
  const screens = remote.filter((r) => r.kind === "screen"), cameras = remote.filter((r) => r.kind === "video");
  const main = screens[0] ?? (on.screen && mine.screen ? { track: mine.screen, trackName: "own-screen" } : cameras[0] ?? (on.video && mine.video ? { track: mine.video, trackName: "own-video" } : null));
  const small = [...screens, ...cameras].filter((r) => r !== main).map((r) => ({ key: r.trackName, track: r.track, name: from(r.trackName), mirror: false }));
  if (on.video && mine.video && main?.track !== mine.video) small.push({ key: "own", track: mine.video, name: "You", mirror: true });
  const teacher = room.people.find((p) => p.host);
  const hands = room.people.filter((p) => p.handUpAt).sort((a, b) => a.handUpAt!.localeCompare(b.handUpAt!));
  const students = room.people.filter((p) => !p.host);

  return (
    <>
      {head}
      {remote.filter((r) => r.kind === "audio").map((r) => <Sound key={r.trackName} track={r.track} />)}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          <Stage track={main?.track ?? null} whole={Boolean(screens[0] || on.screen)} mirror={main?.trackName === "own-video"}>
            {mode === "audio" && !host ? "Sound only, to save data. Choose a picture below to see the class."
              : teacher ? `${teacher.id === room.me.id ? "Your camera is" : `${teacher.name}'s camera is`} off.` : "Waiting for your teacher to come back."}
          </Stage>
          {small.length > 0 && <ul className="flex flex-wrap gap-2">{small.map((s) => <li key={s.key} className="w-36"><Picture track={s.track} mirror={s.mirror} className="aspect-video w-full rounded-lg bg-black object-cover" /><p className="truncate text-xs text-ink-faint">{s.name}</p></li>)}</ul>}
          <div className="flex flex-wrap gap-2">
            {mayTalk && <button type="button" onClick={mic} aria-pressed={on.audio} className={on.audio ? strong : plain}>{on.audio ? <Mic aria-hidden size={18} /> : <MicOff aria-hidden size={18} />}{on.audio ? "Mute" : "Unmute"}</button>}
            {host && <button type="button" onClick={camera} aria-pressed={on.video} className={on.video ? strong : plain}>{on.video ? <Video aria-hidden size={18} /> : <VideoOff aria-hidden size={18} />}{on.video ? "Turn camera off" : "Turn camera on"}</button>}
            {host && canShare && <button type="button" onClick={share} aria-pressed={on.screen} className={on.screen ? strong : plain}><MonitorUp aria-hidden size={18} />{on.screen ? "Stop sharing" : "Share screen"}</button>}
            {!host && !mayTalk && <button type="button" onClick={() => tell({ op: "hand", up: !room.me.handUp })} aria-pressed={room.me.handUp} className={room.me.handUp ? strong : plain}><Hand aria-hidden size={18} />{room.me.handUp ? "Lower hand" : "Raise hand"}</button>}
            <button type="button" onClick={leave} className={`${plain} ml-auto`}>Leave</button>
            {host && <button type="button" disabled={busy} onClick={end} className={danger}>End class</button>}
          </div>
          {!host && mayTalk && !on.audio && <p className="text-sm text-good">You may speak now. Press Unmute.</p>}
          {host && room.closing && <p className="text-sm text-gold">This class closes by itself at {clock(room.closesAt)}.</p>}
          {message}
          {!host && dataChoice}
          <p className="text-xs text-ink-faint">
            {link?.state === "connected" ? (health?.weak ? "Weak connection" : "Good connection") : on.audio || on.video || remote.length || link?.state === "connecting" ? "Connecting the video…" : "Connected"}
            {health && health.usedMB >= 0.1 ? `. ${health.usedMB < 10 ? health.usedMB.toFixed(1) : Math.round(health.usedMB)} MB used so far` : ""}. Picture and sound are not recorded.
          </p>
        </div>

        <div className="space-y-4">
          <section aria-label="People" className="rounded-xl border border-line bg-surface p-4">
            <h2 className="mb-3 font-display font-bold">In the class ({room.people.length})</h2>
            {host && hands.length > 0 && <p className="mb-3 text-sm text-gold">{hands.length === 1 ? `${hands[0].name} has a hand up.` : `${hands.length} hands are up. ${hands[0].name} was first.`}</p>}
            <ul className="max-h-72 space-y-2 overflow-y-auto text-sm">
              {[...room.people].sort((a, b) => Number(b.host) - Number(a.host) || Number(Boolean(b.handUpAt)) - Number(Boolean(a.handUpAt)) || a.name.localeCompare(b.name)).map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="break-words">{p.id === room.me.id ? `${p.name} (you)` : p.name}</span>{p.host && <span className="text-ink-faint"> Staff</span>}
                    {p.handUpAt && <span className="text-gold"> <Hand aria-hidden size={14} className="inline" /> Hand up</span>}
                    {p.canSpeak && !p.host && <span className="text-good"> May speak</span>}
                    {host && !p.host && <span className="block text-xs text-ink-faint">{reach(p)}</span>}
                  </span>
                  {host && !p.host && (
                    <span className="flex gap-1">
                      <button type="button" className={small_} onClick={() => tell({ op: "allow", userId: p.id, on: !p.canSpeak })}>{p.canSpeak ? "Mute" : "Let speak"}<span className="sr-only"> {p.name}</span></button>
                      {p.handUpAt && <button type="button" className={small_} onClick={() => tell({ op: "lower", userId: p.id })}>Lower<span className="sr-only"> {p.name}&apos;s hand</span></button>}
                      <button type="button" className={`${small_} text-bad`} onClick={() => { if (window.confirm(`Remove ${p.name} from the class?`)) void tell({ op: "remove", userId: p.id }); }}>Remove<span className="sr-only"> {p.name}</span></button>
                    </span>
                  )}
                </li>
              ))}
              {host && !students.length && <li className="text-ink-faint">No students have joined yet.</li>}
              {room.removed.map((p) => <li key={p.id} className="flex items-center justify-between gap-2 text-ink-faint"><span>{p.name}, removed</span><button type="button" className={small_} onClick={() => tell({ op: "readmit", userId: p.id })}>Let back in<span className="sr-only"> {p.name}</span></button></li>)}
            </ul>
          </section>
          <Chat messages={messages} host={host} open={room.chatOn} post={post} done={beat} tell={tell} />
        </div>
      </div>
    </>
  );
}

const small_ = "min-h-9 rounded-lg border border-line px-2.5 text-xs hover:border-ink-faint";
const clock = (at: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Kampala" });
const reach = (p: Person) => (!p.health ? "Connecting" : p.health.weak ? "Weak connection" : p.health.sees && p.health.hears ? "Sees and hears the class" : p.health.hears ? "Hears the class" : p.health.sees ? "Sees the class" : "Nothing is reaching them yet");

function Picture({ track, mirror = false, className }: { track: MediaStreamTrack; mirror?: boolean; className: string }) {
  const el = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (el.current) el.current.srcObject = new MediaStream([track]); }, [track]);
  return <video ref={el} autoPlay playsInline muted className={`${className} ${mirror ? "-scale-x-100" : ""}`} />;
}

function Sound({ track }: { track: MediaStreamTrack }) {
  const el = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (el.current) { el.current.srcObject = new MediaStream([track]); void el.current.play().catch(() => undefined); } }, [track]);
  return <audio ref={el} autoPlay />;
}

function Stage({ track, whole, mirror, children }: { track: MediaStreamTrack | null; whole: boolean; mirror: boolean; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [fill, setFill] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setFill(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  // iPhones have no full screen for this, so there the picture fills the page instead.
  const big = () => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (fill || !box.current?.requestFullscreen) return setFill(!fill);
    box.current.requestFullscreen().catch(() => setFill(true));
  };
  return (
    <div ref={box} className={fill ? "fixed inset-0 z-50 bg-black" : "relative aspect-video overflow-hidden rounded-xl bg-black"}>
      {track ? <Picture track={track} mirror={mirror} className={`h-full w-full ${whole || fill ? "object-contain" : "object-cover"}`} /> : <p className="flex h-full items-center justify-center p-6 text-center text-sm text-white">{children}</p>}
      {track && <button type="button" onClick={big} className="absolute bottom-2 right-2 grid size-11 place-items-center rounded-lg bg-black/60 text-white"><Maximize aria-hidden size={18} /><span className="sr-only">Full screen</span></button>}
    </div>
  );
}

function Chat({ messages, host, open, post, done, tell }: { messages: Message[]; host: boolean; open: boolean; post: Post; done(): Promise<void>; tell(body: Record<string, unknown>): Promise<unknown> }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages.length]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setError("");
    try { await post({ op: "chat", text }); setText(""); await done(); }
    catch (err) { setError(words(err, "Your message wasn't sent. Try again.")); }
    finally { setBusy(false); }
  };
  return (
    <section aria-label="Chat" className="rounded-xl border border-line bg-surface p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display font-bold">Chat</h2>
        {host && <button type="button" className={small_} onClick={() => tell({ op: "chat-on", on: !open })}>{open ? "Pause for students" : "Open to students"}</button>}
      </div>
      <ul ref={list} aria-live="polite" className="mb-3 max-h-64 space-y-2 overflow-y-auto text-sm">
        {messages.map((m) => (
          <li key={m.id}>
            <span className={`font-medium ${m.mine ? "text-brand-text" : ""}`}>{m.name}</span> <span className="text-xs text-ink-faint">{clock(m.at)}</span>
            {host && !m.hidden && <button type="button" className="ml-2 min-h-6 text-xs text-ink-faint underline" onClick={() => tell({ op: "hide", id: m.id })}>Hide</button>}
            <p className={`whitespace-pre-wrap break-words ${m.hidden ? "text-ink-faint line-through" : ""}`}>{m.body}</p>
          </li>
        ))}
        {!messages.length && <li className="text-ink-faint">No messages yet.</li>}
      </ul>
      {open || host ? (
        <form onSubmit={send} className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Message to the class" placeholder="Write to the class" className="field !mt-0 min-w-0 flex-1" />
          <button disabled={busy} className={strong}>Send</button>
        </form>
      ) : <p className="text-sm text-ink-faint">The chat is paused.</p>}
      <p role="alert" className="mt-2 text-sm text-bad empty:hidden">{error}</p>
    </section>
  );
}
