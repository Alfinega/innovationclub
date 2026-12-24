import "server-only";

// Cloudflare Realtime, the service EDUCOM's live classes use: it passes on each class's picture and sound, and
// its TURN servers help people on strict mobile networks. The keys stay here on the server. A browser only ever
// asks this site, which checks who may send or receive what before it passes a request on.
// Documentation: https://developers.cloudflare.com/realtime/sfu/api/

const BASE = "https://rtc.live.cloudflare.com/v1";

/** A setting without the space or line end that is easily pasted along with it. */
const setting = (name: string) => process.env[name]?.trim() || undefined;

export const realtimeReady = () => Boolean(setting("CF_REALTIME_APP_ID") && setting("CF_REALTIME_APP_TOKEN"));

type Sdp = { type: "offer" | "answer"; sdp: string };
type Track = { trackName?: string; mid?: string; sessionId?: string; errorCode?: string };
type Reply = { requiresImmediateRenegotiation?: boolean; sessionDescription?: Sdp; tracks?: Track[]; errorCode?: string; errorDescription?: string };

export class RealtimeError extends Error {
  /** The service has dropped this connection, so the page must start a new one. */
  constructor(message: string, readonly gone = false) { super(message); }
}

async function call<T = Reply>(method: "GET" | "POST" | "PUT", path: string, body?: unknown): Promise<T> {
  if (!realtimeReady()) throw new RealtimeError("Live classes are not switched on yet.");
  const res = await fetch(`${BASE}/apps/${setting("CF_REALTIME_APP_ID")}${path}`, {
    method, cache: "no-store", signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${setting("CF_REALTIME_APP_TOKEN")}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as T & Reply;
  if (!res.ok || json.errorCode) {
    console.error("[class]", method, path.replace(/sessions\/[^/]+/, "sessions/…"), res.status, json.errorCode, json.errorDescription);
    if (res.status === 410 || json.errorCode === "session_error") throw new RealtimeError("The video connection dropped.", true);
    throw new RealtimeError("The video service didn't accept that. Try again.");
  }
  return json;
}

export async function newSession() {
  const { sessionId } = await call<{ sessionId?: string }>("POST", "/sessions/new");
  if (!sessionId) throw new RealtimeError("The video service didn't answer. Try again.");
  return sessionId;
}

export const publishTrack = (session: string, offer: Sdp, mid: string, trackName: string) =>
  call("POST", `/sessions/${session}/tracks/new`, { sessionDescription: offer, tracks: [{ location: "local", mid, trackName }] });

export const pullTracks = (session: string, tracks: { sessionId: string; trackName: string; rid: "h" | "q" | null }[]) =>
  call("POST", `/sessions/${session}/tracks/new`, {
    tracks: tracks.map(({ rid, ...t }) => ({ location: "remote", ...t, ...(rid && { simulcast: { preferredRid: rid, priorityOrdering: "asciibetical", ridNotAvailable: "asciibetical" } }) })),
  });

export const renegotiate = (session: string, answer: Sdp) => call("PUT", `/sessions/${session}/renegotiate`, { sessionDescription: answer });

export const closeTracks = (session: string, mids: string[], offer: Sdp) =>
  call("PUT", `/sessions/${session}/tracks/close`, { tracks: mids.map((mid) => ({ mid })), sessionDescription: offer, force: false });

export const preferLayer = (session: string, mids: string[], rid: "h" | "q") =>
  call("PUT", `/sessions/${session}/tracks/update`, { tracks: mids.map((mid) => ({ mid, simulcast: { preferredRid: rid } })) });

/** Stops everything one person sends or receives, whatever their own page does. For someone removed from a class. */
export async function cutOff(session: string) {
  const { tracks = [] } = await call("GET", `/sessions/${session}`);
  const mids = tracks.flatMap((t) => (t.mid ? [{ mid: t.mid }] : []));
  if (mids.length) await call("PUT", `/sessions/${session}/tracks/close`, { tracks: mids, force: true });
}

const STUN_ONLY = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.cloudflare.com:443"] }];

/** Connection servers for one person's visit. Their pass runs out after the class closes. */
export async function iceServers(seconds: number): Promise<{ urls: string | string[]; username?: string; credential?: string }[]> {
  const id = setting("CF_TURN_KEY_ID"), token = setting("CF_TURN_KEY_TOKEN");
  if (!id || !token) return STUN_ONLY;
  try {
    const res = await fetch(`${BASE}/turn/keys/${id}/credentials/generate-ice-servers`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: Math.min(172_800, Math.max(600, Math.ceil(seconds))) }),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const { iceServers } = (await res.json()) as { iceServers?: { urls: string[] }[] };
    return iceServers?.length ? iceServers : STUN_ONLY;
  } catch (err) {
    console.error("[class] no TURN pass", err instanceof Error ? err.message : "");
    return STUN_ONLY;
  }
}
