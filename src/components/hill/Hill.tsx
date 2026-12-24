"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { startHill } from "./scene";

type Connection = { saveData?: boolean; effectiveType?: string };
export type Stop = { build: string; how: string };

/** True where 3D would cost the visitor data, battery or comfort. They get the same six views as pictures. */
function keepStill() {
  const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
  return nav.connection?.saveData || /2g/.test(nav.connection?.effectiveType ?? "") || (nav.deviceMemory ?? 4) <= 1
    || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The picture is always there first. The moving hill covers it only once it is really running. */
export default function Hill({ stops }: { stops: Stop[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hill = useRef<ReturnType<typeof startHill>>(null);
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);
  const chosen = useRef(0);
  const drag = useRef<number>(null);

  useEffect(() => {
    if (keepStill()) return;
    let left = false;
    const start = () =>
      import("./scene").then(({ startHill }) => {
        if (left || !canvas.current) return;
        hill.current = startHill(canvas.current, { from: chosen.current, onLost: () => setRunning(false) });
        setRunning(true);
        if (chosen.current === 0) hill.current.open();
      }).catch(() => undefined); // No 3D here, or the file did not arrive: the picture stays.
    const whenQuiet = () => ("requestIdleCallback" in window ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 300));
    if (document.readyState === "complete") whenQuiet();
    else window.addEventListener("load", whenQuiet, { once: true });
    return () => {
      left = true;
      window.removeEventListener("load", whenQuiet);
      hill.current?.stop();
      hill.current = null;
    };
  }, []);

  const go = (next: number) => {
    const to = Math.max(0, Math.min(stops.length - 1, next));
    chosen.current = to;
    setAt(to);
    hill.current?.go(to);
  };
  const arrow = "flex size-11 shrink-0 items-center justify-center rounded-lg border border-edge disabled:opacity-35 enabled:hover:bg-surface-2";

  return (
    <figure className="min-w-0">
      <div
        className="relative mx-auto aspect-[7/6] w-full max-w-[600px] touch-pan-y select-none"
        onPointerDown={(e) => { drag.current = e.clientX; }}
        onPointerUp={(e) => {
          const moved = e.clientX - (drag.current ?? e.clientX);
          drag.current = null;
          if (Math.abs(moved) > 36) go(at + (moved < 0 ? 1 : -1));
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- already the right size, and the address changes with the stop */}
        <img
          src={`/hill/${running ? 1 : at + 1}.webp`} width={840} height={720} decoding="async" draggable={false}
          alt={`A hill with six terraces. A student stands on terrace ${at + 1}, next to what they built: ${stops[at].build.toLowerCase()}.`}
          className={`absolute inset-0 size-full ${running ? "opacity-0" : ""}`}
        />
        <canvas ref={canvas} aria-hidden className={`absolute inset-0 size-full ${running ? "" : "invisible"}`} />
      </div>
      <figcaption>
        <p className="mt-1 text-center text-ink-faint">The hill is the club. Each terrace is a trimester, holding what you build in it.</p>
        <div className="mt-4 flex items-end gap-2">
          <button type="button" className={arrow} onClick={() => go(at - 1)} disabled={at === 0} aria-label="One trimester down"><ChevronLeft size={20} aria-hidden /></button>
          <div role="group" aria-label="Choose a trimester" className="flex flex-1 items-end gap-1">
            {stops.map((s, i) => (
              <button
                key={s.build} type="button" onClick={() => go(i)} aria-pressed={i === at} aria-label={`Trimester ${i + 1}: ${s.build}`}
                style={{ height: 44 + i * 7 }}
                className={`min-w-0 flex-1 rounded-t-md border-t-[6px] text-lg font-bold ${i === at ? "border-gold-fill bg-brand text-white" : "border-leaf bg-surface-2 text-ink-muted hover:text-ink"}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button type="button" className={arrow} onClick={() => go(at + 1)} disabled={at === stops.length - 1} aria-label="One trimester up"><ChevronRight size={20} aria-hidden /></button>
        </div>
        <div aria-live="polite" className="mt-4 min-h-[7.5rem] sm:min-h-24">
          <p className="text-xl font-bold"><span className="sr-only">Trimester {at + 1}: </span>{stops[at].build}</p>
          <p className="mt-1 text-ink-muted">{stops[at].how}</p>
        </div>
      </figcaption>
    </figure>
  );
}
