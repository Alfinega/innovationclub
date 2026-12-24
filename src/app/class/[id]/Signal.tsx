"use client";

import type { Kind } from "@/lib/live-rules";
import { megabytes, quality, type Mode, type Person } from "./look";
import type { LinkHealth } from "./rtc";

/** A sound level. The square root lets quiet speech show too. */
export function Meter({ level, label }: { level: number; label: string }) {
  const full = Math.min(100, Math.round(Math.sqrt(level) * 100));
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-muted">{label}
      <span role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={full} className="h-2.5 w-24 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-leaf transition-[width] duration-200" style={{ width: `${full}%` }} /></span>
    </span>
  );
}

/** Says in words, with a coloured dot, whether something really flows. */
function Light({ name, on, flows }: { name: string; on: boolean; flows: boolean }) {
  return <li className="flex items-center gap-2"><span aria-hidden className={`size-2.5 rounded-full ${!on ? "bg-edge" : flows ? "bg-good" : "bg-bad"}`} />{name}: {!on ? "off" : flows ? "working" : "not getting through"}</li>;
}

/** How the class is getting through: this device's connection and data, and for staff how many students it reaches. */
export default function Signal({ h, connecting, host, on, mode, people, board }: {
  h: LinkHealth | null; connecting: boolean; host: boolean; on: Record<Kind, boolean>; mode: Mode; people: Person[]; board: boolean;
}) {
  const staffSend = (k: Kind) => people.some((p) => p.host && p.tracks.some((t) => t.kind === k));
  const students = people.filter((p) => !p.host && p.sessionId), known = students.filter((p) => p.health);
  const reached = (k: "hears" | "sees" | "screen") => known.filter((p) => p.health![k]).length;
  return (
    <div className="space-y-2 text-sm text-ink-faint">
      <p>
        {connecting ? "Connecting the video…" : h ? `${quality(h)} connection` : "Connected"}{h && h.used >= 0.1 ? `. ${megabytes(h.used)} used so far` : ""}. Picture and sound are not recorded.
      </p>
      {host && students.length > 0 && <p className="text-ink-muted">Of {students.length} {students.length === 1 ? "student" : "students"} here, {reached("hears")} hear you{on.video && `, ${reached("sees")} see your camera`}{on.screen && `, ${reached("screen")} see your screen`}.</p>}
      {h && (
        <details>
          <summary className="w-fit text-brand-text">Connection details</summary>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {host ? <>
              <Light name="Your sound" on={on.audio} flows={h.sending.has("audio")} />
              <Light name="Your camera" on={on.video} flows={h.sending.has("video")} />
              <Light name="Your screen" on={on.screen} flows={h.sending.has("screen")} />
            </> : <>
              <Light name="Teacher's sound" on={staffSend("audio")} flows={h.hears} />
              <Light name="Teacher's camera" on={mode !== "audio" && staffSend("video")} flows={h.sees} />
              <Light name="Shared screen" on={mode !== "audio" && staffSend("screen")} flows={h.screen} />
            </>}
            <Light name="Whiteboard" on={board} flows />
            <li>Delay: {h.delay === null ? "not known yet" : `${h.delay} ms`}, {h.lost.toFixed(1)}% lost</li>
            <li>Sent {megabytes(h.sentMB)}, received {megabytes(h.gotMB)}</li>
          </ul>
        </details>
      )}
    </div>
  );
}
