"use client";

import { useEffect, useRef, useState } from "react";

type Connection = { saveData?: boolean; effectiveType?: string };

/** The still picture is always on the page. The 3D shape covers it only once it is really running. */
export default function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const net = (navigator as Navigator & { connection?: Connection }).connection;
    const light = net?.saveData || /2g/.test(net?.effectiveType ?? "");
    if (light || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let stop: (() => void) | undefined;
    let left = false;
    import("./scene")
      .then(({ startScene }) => {
        if (left || !canvas.current) return;
        stop = startScene(canvas.current);
        setRunning(true);
      })
      // No 3D on this device, or the file did not arrive: the still picture stays.
      .catch(() => undefined);
    return () => {
      left = true;
      stop?.();
    };
  }, []);

  return (
    <div className="relative h-[300px] overflow-hidden rounded-2xl border border-line bg-surface sm:h-[420px]" aria-hidden="true">
      <svg viewBox="0 0 800 420" className="absolute inset-0 size-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="ball" cx="38%" cy="32%" r="70%">
            <stop offset="0" stopColor="#7ea8f8" /><stop offset="0.5" stopColor="#2c6fed" /><stop offset="1" stopColor="#0d2a66" />
          </radialGradient>
        </defs>
        <circle cx="400" cy="210" r="118" fill="url(#ball)" />
        <g fill="none" stroke="#d4a843" strokeOpacity="0.45">
          <ellipse cx="400" cy="210" rx="170" ry="60" /><ellipse cx="400" cy="210" rx="170" ry="60" transform="rotate(60 400 210)" />
          <ellipse cx="400" cy="210" rx="170" ry="60" transform="rotate(120 400 210)" />
        </g>
      </svg>
      <canvas ref={canvas} className={`absolute inset-0 size-full outline-none transition-opacity duration-700 ${running ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
