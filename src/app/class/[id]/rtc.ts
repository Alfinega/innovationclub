import type { Health, Kind } from "@/lib/live-rules";

// One person's connection to a live class: a single link to the video service. Every change (send something,
// receive something, stop) is agreed through this site's own API, one at a time. Adapted from EDUCOM's lessons.

export type Post = <T = Record<string, unknown>>(body: Record<string, unknown>) => Promise<T>;
type Sdp = { type: "offer" | "answer"; sdp: string };
export type Remote = { trackName: string; kind: Kind; mid: string; track: MediaStreamTrack; lastFlow: number };
export type Wanted = { sessionId: string; trackName: string; kind: Kind; rid: "h" | "q" | null };
export type LinkHealth = Health & { usedMB: number; rttMs: number | null; lossPct: number };

export class LiveLink {
  private pc: RTCPeerConnection;
  private chain: Promise<unknown> = Promise.resolve();
  private session: Promise<string> | null = null;
  private local = new Map<Kind, RTCRtpTransceiver>();
  private pending = new Set<string>();
  private seen = new Map<string, number>();
  private packets = { lost: 0, got: 0 };
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dead = false;
  private closed = false;
  readonly remote = new Map<string, Remote>();

  /** onDead runs once, when this link can't be used any more. The page then builds a new one. */
  constructor(private post: Post, iceServers: RTCIceServer[], private onChange: () => void, private onDead: () => void) {
    this.pc = new RTCPeerConnection({ iceServers, bundlePolicy: "max-bundle" });
    this.pc.addEventListener("connectionstatechange", () => {
      const now = this.pc.connectionState;
      if (now === "failed") this.die();
      else if (now === "disconnected") this.timer ??= setTimeout(() => { if (this.pc.connectionState !== "connected") this.die(); }, 7000);
      else if (now === "connected" && this.timer) { clearTimeout(this.timer); this.timer = null; }
      this.onChange();
    });
  }

  get state() { return this.pc.connectionState; }

  private die() {
    if (this.dead || this.closed) return;
    this.dead = true;
    this.onDead();
  }

  /** One agreement at a time. One that fails doesn't stop those after it. */
  private run<T>(step: () => Promise<T>): Promise<T> {
    const guarded = () => step().catch((err: unknown) => {
      if ((err as { gone?: boolean })?.gone) this.die();
      throw err;
    });
    const next = this.chain.then(guarded, guarded);
    this.chain = next.catch(() => undefined);
    return next;
  }

  private connect() {
    this.session ??= this.post<{ sessionId: string }>({ op: "rtc-session" }).then((r) => r.sessionId);
    this.session.catch(() => { this.session = null; });
    return this.session;
  }

  private async offer(): Promise<Sdp> {
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    return { type: "offer", sdp: offer.sdp! };
  }

  send(kind: Kind, track: MediaStreamTrack) {
    return this.run(async () => {
      if (this.closed) return;
      await this.connect();
      const old = this.local.get(kind);
      if (old) return old.sender.replaceTrack(track);
      const line = this.pc.addTransceiver(track, {
        direction: "sendonly",
        // The camera goes out in two sizes, so each student gets the one their data allows.
        sendEncodings: kind === "video"
          ? [{ rid: "q", scaleResolutionDownBy: 2, maxBitrate: 120_000, maxFramerate: 15 }, { rid: "h", maxBitrate: 450_000, maxFramerate: 20 }]
          : [kind === "screen" ? { maxBitrate: 350_000, maxFramerate: 5 } : { maxBitrate: 32_000 }],
      });
      try {
        const offer = await this.offer();
        const { answer } = await this.post<{ answer: Sdp }>({ op: "publish", offer, mid: line.mid, kind });
        await this.pc.setRemoteDescription(answer);
      } catch (err) {
        line.stop();
        if (this.pc.signalingState === "have-local-offer") await this.pc.setLocalDescription({ type: "rollback" });
        throw err;
      }
      this.local.set(kind, line);
      this.onChange();
    });
  }

  /** Stops the camera, microphone or screen, and its light on the device. */
  stop(kind: Kind) {
    return this.run(async () => {
      const line = this.local.get(kind);
      if (!line || this.closed) return;
      this.local.delete(kind);
      line.sender.track?.stop();
      await line.sender.replaceTrack(null);
      await this.drop([line], kind);
    });
  }

  private async drop(lines: RTCRtpTransceiver[], kind: Kind | null) {
    const mids = lines.map((l) => l.mid);
    lines.forEach((l) => { l.direction = "inactive"; });
    const offer = await this.offer();
    const { answer } = await this.post<{ answer?: Sdp }>({ op: "close", mids, offer, kind });
    if (answer) await this.pc.setRemoteDescription(answer);
    this.onChange();
  }

  receive(wanted: Wanted[]) {
    const fresh = wanted.filter((w) => !this.remote.has(w.trackName) && !this.pending.has(w.trackName));
    if (!fresh.length) return Promise.resolve();
    fresh.forEach((w) => this.pending.add(w.trackName));
    return this.run(async () => {
      if (this.closed) return;
      await this.connect();
      const r = await this.post<{ offer?: Sdp; tracks: { trackName?: string; mid?: string; errorCode?: string }[] }>({ op: "pull", tracks: fresh.map(({ sessionId, trackName, rid }) => ({ sessionId, trackName, rid })) });
      if (r.offer) {
        await this.pc.setRemoteDescription(r.offer);
        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        await this.post({ op: "renegotiate", answer: { type: "answer", sdp: answer.sdp } });
      }
      for (const t of r.tracks) {
        const w = fresh.find((x) => x.trackName === t.trackName);
        const line = t.mid && !t.errorCode ? this.pc.getTransceivers().find((x) => x.mid === t.mid) : undefined;
        if (w && line) this.remote.set(w.trackName, { trackName: w.trackName, kind: w.kind, mid: t.mid!, track: line.receiver.track, lastFlow: performance.now() });
      }
      this.onChange();
    }).finally(() => fresh.forEach((w) => this.pending.delete(w.trackName)));
  }

  /** Stops receiving these: the person left or turned it off, or this device chose to use less data. */
  drops(names: string[]) {
    const gone = names.flatMap((n) => this.remote.get(n) ?? []);
    if (!gone.length) return Promise.resolve();
    gone.forEach((g) => this.remote.delete(g.trackName));
    this.onChange();
    return this.run(async () => {
      if (this.closed) return;
      await this.drop(this.pc.getTransceivers().filter((t) => gone.some((g) => g.mid === t.mid)), null);
    });
  }

  /** A bigger or a smaller picture. */
  layer(rid: "h" | "q") {
    const mids = [...this.remote.values()].filter((r) => r.kind === "video").map((r) => r.mid);
    return mids.length ? this.run(() => this.post({ op: "layer", mids, rid })) : Promise.resolve();
  }

  /** What is arriving. Call every few seconds: it compares with the call before. */
  async health(): Promise<LinkHealth> {
    const h: LinkHealth = { hears: false, sees: false, weak: false, usedMB: 0, rttMs: null, lossPct: 0 };
    let lost = 0, got = 0, bytes = 0, path = 0;
    (await this.pc.getStats()).forEach((r) => {
      if (r.type === "inbound-rtp") {
        bytes += r.bytesReceived ?? 0; lost += r.packetsLost ?? 0; got += r.packetsReceived ?? 0;
        const line = [...this.remote.values()].find((x) => x.mid === r.mid);
        const more = (r.bytesReceived ?? 0) - (this.seen.get(r.id) ?? 0);
        this.seen.set(r.id, r.bytesReceived ?? 0);
        if (!line || more <= 0) return;
        line.lastFlow = performance.now();
        if (line.kind === "audio") h.hears = true; else h.sees = true;
      } else if (r.type === "outbound-rtp") bytes += r.bytesSent ?? 0;
      else if (r.type === "candidate-pair" && r.nominated) {
        path += (r.bytesSent ?? 0) + (r.bytesReceived ?? 0);
        if (r.currentRoundTripTime != null) h.rttMs = Math.round(r.currentRoundTripTime * 1000);
      }
    });
    const dLost = Math.max(0, lost - this.packets.lost), dGot = Math.max(0, got - this.packets.got);
    this.packets = { lost, got };
    h.lossPct = dLost + dGot ? (100 * dLost) / (dLost + dGot) : 0;
    h.weak = (h.rttMs ?? 0) > 600 || h.lossPct > 8;
    h.usedMB = Math.max(bytes, path) / 1e6;
    return h;
  }

  /** Pictures that stopped arriving. The page lets go of them and asks again. */
  stalled(ms = 10_000) {
    const now = performance.now();
    return [...this.remote.values()].filter((r) => r.kind !== "audio" && now - r.lastFlow > ms).map((r) => r.trackName);
  }

  /** keep leaves the camera and microphone running, to send them on a new link. */
  close(keep = false) {
    this.closed = true;
    if (this.timer) clearTimeout(this.timer);
    if (!keep) this.local.forEach((l) => l.sender.track?.stop());
    this.pc.close();
  }
}
