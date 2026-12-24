"use client";

import { useLinkStatus } from "next/link";

/** Inside a link: a line along the top of the screen while the next page is on its way, for slow connections. */
export default function NavWait() {
  return <span aria-hidden className={`nav-wait ${useLinkStatus().pending ? "nav-wait-on" : ""}`} />;
}
