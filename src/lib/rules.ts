// The club's own rules, kept free of database and page code so they can be tested alone.

export const POINTS = { EASY: 10, MEDIUM: 20, HARD: 30 } as const;
export type Level = keyof typeof POINTS;

/**
 * Points for a first correct answer. A quiz can be guessed, so it pays in full
 * on the first try, half on the second and nothing after that. Code always
 * pays in full, because trying again is how code gets written.
 */
export function pointsFor(level: Level, kind: "QUIZ" | "CODE", wrongBefore: number) {
  const full = POINTS[level];
  if (kind === "CODE" || wrongBefore === 0) return full;
  return wrongBefore === 1 ? full / 2 : 0;
}

/** Code challenges in the Python subject are written in Python, and all others in JavaScript. */
export const codeLanguage = (track: string) => (track === "PYTHON" ? "Python" : "JavaScript");

/** In a program, args holds one text: the lines that input() reads. */
export type Case = { args: unknown[]; expected: unknown; hidden?: boolean };

export function sameValue(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") return a === b || Math.abs(a - b) < 1e-9;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((k) => Object.hasOwn(b, k) && sameValue((a as never)[k], (b as never)[k]));
}

/** shown is how the student's own language writes the value, when that differs from JSON. */
export type RunOutput = { value?: unknown; error?: string; shown?: string };

/** Printed answers match when each line does. Spaces at the end of a line and empty lines at the end don't count. */
const printed = (text: unknown) => String(text ?? "").split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
export const sameOutput = (a: unknown, b: unknown) => printed(a) === printed(b);
const squeezed = (text: unknown) => printed(text).toLowerCase().replace(/\s+/g, "");
const decimals = (text: string) => text.split(".")[1]?.length ?? 0;
/** Says what is wrong when a printed answer is almost right in a way that is hard to see. */
export function closeHint(got: unknown, wanted: unknown) {
  if (sameOutput(got, wanted)) return null;
  if (squeezed(got) === squeezed(wanted)) return "Very close. Only capital letters or spaces are different.";
  const a = printed(got).split(/\s+/), b = printed(wanted).split(/\s+/);
  const number = /^-?\d+(\.\d+)?$/;
  const close = a.length === b.length && a.every((x, i) => x === b[i] || (number.test(x) && number.test(b[i]) && decimals(x) !== decimals(b[i]) && Number(Number(x).toFixed(decimals(b[i]))) === Number(b[i])));
  return close ? "Very close. The numbers are right, but check how many decimal places to print." : null;
}

/** Compares what the student's code gave with the answers held on the server. In a program, that is what it printed. */
export function judge(cases: Case[], outputs: RunOutput[], program = false) {
  const same = program ? sameOutput : sameValue;
  return cases.map((c, i) => {
    const out = outputs[i];
    const passed = Boolean(out) && !out.error && same(out.value, c.expected);
    return { passed, hidden: Boolean(c.hidden), expected: c.hidden ? undefined : c.expected };
  });
}

/** Other people see a learner's first name and one initial, never the full name. */
export function publicName(name: string) {
  const parts = name.trim().split(/\s+/);
  return parts.length < 2 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export type Score = { id: string; points: number; solved: number; last: number };

/** Highest points first; on a tie, whoever got there first. Equal rows share a rank. */
export function rank<T extends Score>(rows: T[]) {
  const sorted = [...rows].sort((a, b) => b.points - a.points || a.last - b.last || a.id.localeCompare(b.id));
  let place = 0;
  return sorted.map((row, i) => {
    const prev = sorted[i - 1];
    if (!prev || prev.points !== row.points || prev.last !== row.last) place = i + 1;
    return { ...row, place };
  });
}

export function feeBalance(fee: { amount: number; payments: { amount: number; cancelledAt: Date | null }[] }) {
  return fee.amount - fee.payments.reduce((sum, p) => sum + (p.cancelledAt ? 0 : p.amount), 0);
}

export const READY = { lessons: 80, attendance: 75, marks: 60 } as const;

export function percent(part: number, whole: number) {
  return whole === 0 ? null : Math.round((part / whole) * 100);
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-");
}

/** Only plain web addresses may be stored as links; "javascript:" and the like are refused. */
export function webAddress(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Where to go after signing in: a page of this site only. */
export function safeNext(value: string | null | undefined) {
  return value && /^\/dashboard(\/[\w\-/]*)?$/.test(value) ? value : "/dashboard";
}

const DAY_MS = 86400_000;
/** The day in Kampala, which is always UTC+3, as text such as 2026-12-24. */
export const kampalaDay = (at: Date) => new Date(at.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
const moveDay = (day: string, by: number) => new Date(Date.parse(day) + by * DAY_MS).toISOString().slice(0, 10);

/**
 * Days in a row with some learning. A streak stays alive all through the next day,
 * so someone who learned yesterday still has today to carry it on.
 */
export function streak(active: Iterable<string>, today: string) {
  const days = new Set(active);
  let now = 0;
  for (let d = days.has(today) ? today : moveDay(today, -1); days.has(d); d = moveDay(d, -1)) now++;
  let best = 0;
  for (const start of days) {
    if (days.has(moveDay(start, -1))) continue;
    let length = 1;
    while (days.has(moveDay(start, length))) length++;
    best = Math.max(best, length);
  }
  const lastSeven = Array.from({ length: 7 }, (_, i) => moveDay(today, i - 6)).map((day) => ({ day, done: days.has(day) }));
  return { now, best, today: days.has(today), lastSeven };
}

/** Points earned in each of the last weeks, oldest first. A week starts on Monday. */
export function weeklyPoints(solves: { points: number; solvedAt: Date }[], today: string, weeks: number) {
  const monday = (day: string) => moveDay(day, -((new Date(day).getUTCDay() + 6) % 7));
  const rows = Array.from({ length: weeks }, (_, i) => ({ start: moveDay(monday(today), (i - weeks + 1) * 7), points: 0 }));
  const by = new Map(rows.map((r) => [r.start, r]));
  for (const s of solves) {
    const row = by.get(monday(kampalaDay(s.solvedAt)));
    if (row) row.points += s.points;
  }
  return rows;
}
