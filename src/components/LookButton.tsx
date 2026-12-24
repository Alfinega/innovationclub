"use client";

import { Moon, Sun } from "lucide-react";

/** Switches between light and dark, and keeps the choice on this device for a year. */
export default function LookButton({ className }: { className: string }) {
  const change = () => {
    const dark = document.documentElement.classList.toggle("dark");
    document.cookie = `look=${dark ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
  };
  return (
    <button type="button" onClick={change} className={className}>
      <Moon size={18} aria-hidden className="look-moon" /><Sun size={18} aria-hidden className="look-sun" />
      <span className="look-moon">Dark colours</span><span className="look-sun">Light colours</span>
    </button>
  );
}
