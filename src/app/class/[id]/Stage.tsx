"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize, Minimize, Presentation, Video, X } from "lucide-react";
import { plain } from "./look";

export function Picture({ track, mirror = false, className }: { track: MediaStreamTrack; mirror?: boolean; className: string }) {
  const el = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (el.current) el.current.srcObject = new MediaStream([track]); }, [track]);
  return <video ref={el} autoPlay playsInline muted className={`${className} ${mirror ? "-scale-x-100" : ""}`} />;
}

export function Sound({ track }: { track: MediaStreamTrack }) {
  const el = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (el.current) { el.current.srcObject = new MediaStream([track]); void el.current.play().catch(() => undefined); } }, [track]);
  return <audio ref={el} autoPlay />;
}

export type View = "video" | "board";

/** The big picture of the class, video or whiteboard, which can fill the screen. */
export default function Stage({ view, onView, tools, children }: { view: View; onView(v: View): void; tools: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [native, setNative] = useState(false), [fill, setFill] = useState(false);
  const big = native || fill;
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setFill(false); };
    const change = () => setNative(document.fullscreenElement !== null);
    window.addEventListener("keydown", esc);
    document.addEventListener("fullscreenchange", change);
    return () => { window.removeEventListener("keydown", esc); document.removeEventListener("fullscreenchange", change); };
  }, []);
  // iPhones have no full screen for this, so there it fills the page instead.
  const grow = () => {
    if (document.fullscreenElement) return void document.exitFullscreen();
    if (fill || !box.current?.requestFullscreen) return setFill(!fill);
    box.current.requestFullscreen().catch(() => setFill(true));
  };
  return (
    <div ref={box} className={big ? `overflow-auto bg-bg p-2 ${fill ? "fixed inset-0 z-50" : ""}` : ""}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div role="group" aria-label="What to show" className="flex gap-1">
          {([["video", "Video", Video], ["board", "Whiteboard", Presentation]] as const).map(([v, label, Icon]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => onView(v)} className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-medium ${view === v ? "bg-brand/10 text-brand-text" : "text-ink-muted hover:bg-surface-2"}`}><Icon aria-hidden size={18} />{label}</button>
          ))}
        </div>
        <button type="button" onClick={grow} className={plain}>{big ? <Minimize aria-hidden size={18} /> : <Maximize aria-hidden size={18} />}<span className="sr-only sm:not-sr-only">{big ? "Leave full screen" : "Full screen"}</span></button>
      </div>
      {/* As big as fits with nothing cut off, leaving room for the buttons above it. */}
      <div className="mx-auto w-full" style={big ? { maxWidth: `calc((100dvh - ${view === "board" && tools ? 10 : view === "board" ? 8 : 5}rem) * 16 / 9)` } : undefined}>{children}</div>
    </div>
  );
}

const CORNERS = ["right-2 bottom-2", "left-2 bottom-2", "left-2 top-2", "right-2 top-2"];

/** The teacher's camera over the whiteboard. A press moves it to the next corner, so that it never hides the work. */
export function CornerCamera({ track, mirror }: { track: MediaStreamTrack; mirror: boolean }) {
  const [corner, setCorner] = useState(0), [hidden, setHidden] = useState(false);
  if (hidden) return <button type="button" onClick={() => setHidden(false)} className="absolute right-2 bottom-2 z-10 min-h-11 rounded-lg bg-black/70 px-3 text-sm text-white">Show camera</button>;
  return (
    <div className={`absolute z-10 w-[28%] ${CORNERS[corner]}`}>
      <button type="button" aria-label="Move the camera to another corner" onClick={() => setCorner((corner + 1) % 4)} className="block w-full overflow-hidden rounded-lg border-2 border-white bg-black"><Picture track={track} mirror={mirror} className="aspect-video w-full object-cover" /></button>
      <button type="button" aria-label="Hide the camera" onClick={() => setHidden(true)} className="absolute right-0 top-0 grid size-8 place-items-center rounded-lg bg-black/70 text-white"><X aria-hidden size={16} /></button>
    </div>
  );
}
