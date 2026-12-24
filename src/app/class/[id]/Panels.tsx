"use client";

import { useEffect, useRef, useState } from "react";
import { Hand } from "lucide-react";
import { clock, megabytes, panel, plain, quality, small, strong, words, type Message, type Person, type RoomState, type Tell } from "./look";
import type { Post } from "./rtc";

const tick = "flex min-h-11 items-center gap-3";

/** Who is waiting to be let in. Shown above everything else, since they can do nothing until staff answer. */
export function Waiting({ people, tell }: { people: RoomState["waiting"]; tell: Tell }) {
  if (!people.length) return null;
  return (
    <section aria-label="Waiting room" className="rounded-xl border border-gold/50 bg-gold/10 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-bold">Waiting to come in ({people.length})</h2>
        {people.length > 1 && <button type="button" className={small} onClick={() => tell({ op: "admit" })}>Let everyone in</button>}
      </div>
      <ul className="space-y-2">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">{p.name}
            <span className="flex gap-1">
              <button type="button" className={small} onClick={() => tell({ op: "admit", userId: p.id })}>Let in<span className="sr-only"> {p.name}</span></button>
              <button type="button" className={`${small} text-bad`} onClick={() => tell({ op: "remove", userId: p.id })}>Turn away<span className="sr-only"> {p.name}</span></button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const reach = (p: Person) => {
  const h = p.health;
  if (!p.sessionId) return null; // in another room, or not connected yet
  if (!h) return "Connecting";
  const gets = h.hears && h.sees ? "Sees and hears the class" : h.hears ? `Hears the class${h.soundOnly ? ", sound only to save data" : ""}` : h.sees ? "Sees the class" : "Nothing is reaching them yet";
  return `${gets}${h.screen ? ", and the screen" : ""}. ${quality(h)}${h.delay === null ? "" : `, ${h.delay} ms`}, ${megabytes(h.used)}`;
};

export function People({ room, host, tell }: { room: RoomState; host: boolean; tell: Tell }) {
  const hands = room.people.filter((p) => p.handUpAt).sort((a, b) => a.handUpAt!.localeCompare(b.handUpAt!));
  const order = [...room.people].sort((a, b) => Number(b.host) - Number(a.host) || Number(Boolean(b.handUpAt)) - Number(Boolean(a.handUpAt)) || a.name.localeCompare(b.name));
  return (
    <section aria-label="People" className={panel}>
      <h2 className="mb-3 font-bold">{room.me.room && !host ? `In Room ${room.me.room}` : room.meeting ? "In the meeting" : "In the class"} ({room.people.length})</h2>
      {host && hands.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-gold">{hands.length === 1 ? `${hands[0].name} has a hand up.` : `${hands.length} hands are up. ${hands[0].name} was first.`}</p>
          {hands.length > 1 && <button type="button" className={small} onClick={() => tell({ op: "lower" })}>Lower all hands</button>}
        </div>
      )}
      <ul className="max-h-72 space-y-2 overflow-y-auto">
        {order.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
            <span className="min-w-0">
              <span className="break-words">{p.id === room.me.id ? `${p.name} (you)` : p.name}</span>{p.host && !room.meeting && <span className="text-ink-faint"> Staff</span>}
              {host && p.room !== null && <span className="text-ink-faint"> Room {p.room}</span>}
              {p.handUpAt && <span className="text-gold"> <Hand aria-hidden size={14} className="inline" /> Hand up</span>}
              {p.canSpeak && !p.host && <span className="text-good"> May speak</span>}
              {host && !p.host && <span className="block text-sm text-ink-faint">{reach(p)}</span>}
            </span>
            {host && !p.host && (
              <span className="flex gap-1">
                <button type="button" className={small} onClick={() => tell({ op: "allow", userId: p.id, on: !p.canSpeak })}>{p.canSpeak ? "Mute" : "Let speak"}<span className="sr-only"> {p.name}</span></button>
                {p.handUpAt && <button type="button" className={small} onClick={() => tell({ op: "lower", userId: p.id })}>Lower<span className="sr-only"> {p.name}&apos;s hand</span></button>}
                <button type="button" className={`${small} text-bad`} onClick={() => { if (window.confirm(`Remove ${p.name} from the class?`)) void tell({ op: "remove", userId: p.id }); }}>Remove<span className="sr-only"> {p.name}</span></button>
              </span>
            )}
          </li>
        ))}
        {host && !room.meeting && room.people.every((p) => p.host) && <li className="text-ink-faint">No students have joined yet.</li>}
        {room.removed.map((p) => <li key={p.id} className="flex items-center justify-between gap-2 text-ink-faint"><span>{p.name}, removed</span><button type="button" className={small} onClick={() => tell({ op: "readmit", userId: p.id })}>Let back in<span className="sr-only"> {p.name}</span></button></li>)}
      </ul>
      {host && !room.meeting && (
        <div className="mt-3 border-t border-line pt-2">
          <label className={tick}><input type="checkbox" checked={room.openMic} onChange={(e) => tell({ op: "open-mic", on: e.target.checked })} className="size-5 accent-brand" />Anyone can use their microphone</label>
          <label className={tick}><input type="checkbox" checked={room.waitingRoom} onChange={(e) => tell({ op: "waiting-room", on: e.target.checked })} className="size-5 accent-brand" />New people wait until I let them in</label>
        </div>
      )}
    </section>
  );
}

/** Staff split the class into small groups that hear and see only each other, visit them, and bring everyone back. */
export function Rooms({ room, tell }: { room: RoomState; tell: Tell }) {
  const [count, setCount] = useState("2"), [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const others = room.people.filter((p) => (room.meeting ? p.id !== room.me.id : !p.host));
  const ask: Tell = async (body) => { setBusy(true); await tell(body); setBusy(false); };
  return (
    <section aria-label="Breakout rooms" className={panel}>
      <h2 className="mb-2 font-bold">Breakout rooms</h2>
      {!room.breakouts ? (
        <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void ask({ op: "rooms-open", rooms: Number(count) }); }}>
          <p className="text-sm text-ink-muted">Share everyone out at random. In a room they hear only each other, and all may speak.</p>
          <div className="flex items-end gap-2">
            <label className="text-sm text-ink-muted">How many rooms<input type="number" min={2} max={20} required value={count} onChange={(e) => setCount(e.target.value)} className="field !w-24 block" /></label>
            <button disabled={busy} className={plain}>Open rooms</button>
          </div>
        </form>
      ) : <>
        <ul className="space-y-3">
          {[null, ...Array.from({ length: room.breakouts }, (_, i) => i + 1)].map((n) => {
            const name = n ? `Room ${n}` : "Main room", inside = others.filter((p) => p.room === n);
            return (
              <li key={name}>
                <div className="flex min-h-11 items-center justify-between gap-2"><span className="font-medium">{name}</span>
                  {room.me.room === n ? <span className="text-sm text-good">You are here</span> : <button type="button" disabled={busy} className={small} onClick={() => ask({ op: "room-visit", room: n })}>{n ? "Visit" : "Go back"}<span className="sr-only"> {name}</span></button>}
                </div>
                <ul className="space-y-1">
                  {inside.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 text-ink-muted">{p.name}
                      <select aria-label={`Move ${p.name}`} disabled={busy} value={p.room ?? ""} onChange={(e) => ask({ op: "room-move", userId: p.id, room: Number(e.target.value) || null })} className="field !mt-0 !w-auto">
                        <option value="">Main room</option>{Array.from({ length: room.breakouts }, (_, i) => <option key={i} value={i + 1}>Room {i + 1}</option>)}
                      </select>
                    </li>
                  ))}
                  {n && !inside.length && <li className="text-sm text-ink-faint">Empty</li>}
                </ul>
              </li>
            );
          })}
        </ul>
        <form className="my-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void ask({ op: "chat", text, everyRoom: true }).then(() => setText("")); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Message to every room" placeholder="Write to every room" className="field !mt-0 min-w-0 flex-1" />
          <button disabled={busy} className={plain}>Send<span className="sr-only"> to every room</span></button>
        </form>
        <button type="button" disabled={busy} className={`${strong} w-full`} onClick={() => ask({ op: "rooms-close" })}>Close rooms and bring everyone back</button>
      </>}
    </section>
  );
}

export function Chat({ messages, host, open, where, post, done, tell }: { messages: Message[]; host: boolean; open: boolean; where: string; post: Post; done(): Promise<void>; tell: Tell }) {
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
    <section aria-label="Chat" className={panel}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-bold">Chat</h2>
        {host && <button type="button" className={small} onClick={() => tell({ op: "chat-on", on: !open })}>{open ? "Pause for students" : "Open to students"}</button>}
      </div>
      <ul ref={list} aria-live="polite" className="mb-3 max-h-64 space-y-2 overflow-y-auto">
        {messages.map((m) => (
          <li key={m.id}>
            <span className={`font-medium ${m.mine ? "text-brand-text" : ""}`}>{m.name}</span> <span className="text-sm text-ink-faint">{m.everyRoom && "to every room, "}{clock(m.at)}</span>
            {host && !m.hidden && <button type="button" className="ml-2 min-h-6 text-sm text-ink-faint underline" onClick={() => tell({ op: "hide", id: m.id })}>Hide</button>}
            <p className={`whitespace-pre-wrap break-words ${m.hidden ? "text-ink-faint line-through" : ""}`}>{m.body}</p>
          </li>
        ))}
        {!messages.length && <li className="text-ink-faint">No messages yet.</li>}
      </ul>
      {open || host ? (
        <form onSubmit={send} className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label={`Message to ${where}`} placeholder={`Write to ${where}`} className="field !mt-0 min-w-0 flex-1" />
          <button disabled={busy} className={strong}>Send</button>
        </form>
      ) : <p className="text-sm text-ink-faint">The chat is paused.</p>}
      <p role="alert" className="mt-2 text-bad empty:hidden">{error}</p>
    </section>
  );
}
