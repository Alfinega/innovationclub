"use client";

import { useState } from "react";
import { secondButtonClass } from "./ui";

/** The registration page with this school already filled in, to send to students. */
export default function ShareLink({ school }: { school: string }) {
  const [done, setDone] = useState("");
  const path = `/register?school=${encodeURIComponent(school)}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.origin + path); setDone("Copied. Paste it into your class group."); }
    catch { setDone("Copying isn't allowed here. Open the link and copy its address instead."); }
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={secondButtonClass}>Copy the registration link</button>
        <a href={path} target="_blank" rel="noopener" className={secondButtonClass}>Open it</a>
      </div>
      <p role="status" className="mt-2 text-good empty:hidden">{done}</p>
    </div>
  );
}
