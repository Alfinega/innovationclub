// Shapes and words shared by the parts of the class page.
import type { Health, Kind } from "@/lib/live-rules";
import type { Step } from "@/lib/board";

export type Person = { id: string; name: string; host: boolean; handUpAt: string | null; canSpeak: boolean; room: number | null; sessionId: string | null; tracks: { name: string; kind: Kind }[]; health: Health | null };
export type Message = { id: number; mine: boolean; name: string; body: string; at: string; hidden: boolean; everyRoom: boolean };
type Named = { id: string; name: string };
export type RoomState = {
  status: string; chatOn: boolean; openMic: boolean; waitingRoom: boolean; breakouts: number; meeting: boolean; closesAt: string; closing: boolean;
  me: { id: string; canSpeak: boolean; handUp: boolean; room: number | null };
  people: Person[]; waiting: Named[]; removed: Named[]; messages: Message[]; hidden: number[]; board: { id: number; step: Step }[];
};
export type Mode = "audio" | "low" | "normal";
/** Asks the site for something, then checks in, and says so if it was refused. */
export type Tell = (body: Record<string, unknown>) => Promise<unknown>;

export class Refused extends Error {
  constructor(message: string, readonly gone: boolean, readonly moved: boolean, readonly away: boolean) { super(message); }
}
export const words = (err: unknown, other: string) => (err instanceof Refused ? err.message : other);

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2 font-medium disabled:opacity-50";
export const plain = `${button} border-edge bg-surface text-ink hover:bg-surface-2`;
export const strong = `${button} border-brand bg-brand text-white hover:bg-brand-dim`;
export const danger = `${button} border-bad/50 text-bad hover:bg-bad/10`;
export const small = "min-h-11 rounded-lg border border-edge px-3 text-sm hover:bg-surface-2 disabled:opacity-50";
export const panel = "rounded-xl border border-line bg-surface p-4";

export const clock = (at: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Kampala" });
export const megabytes = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} MB`;
export const quality = (h: { weak: boolean; delay: number | null; lost: number }) => (h.weak ? "Weak" : (h.delay ?? 0) > 250 || h.lost > 2 ? "Fair" : "Good");
