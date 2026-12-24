// Says in the build log whether live classes will work: which settings are missing, and whether Cloudflare
// accepts them. It prints names and yes or no, never a value, and it never stops a build.
const BASE = "https://rtc.live.cloudflare.com/v1";
const NAMES = ["CF_REALTIME_APP_ID", "CF_REALTIME_APP_TOKEN", "CF_TURN_KEY_ID", "CF_TURN_KEY_TOKEN"] as const;
const [app, appToken, turn, turnToken] = NAMES.map((n) => process.env[n]?.trim());

async function accepted(path: string, token: string, body?: object) {
  try {
    const res = await fetch(BASE + path, {
      method: "POST", signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body),
    });
    return res.ok ? "accepted" : `refused, status ${res.status}`;
  } catch {
    return "no answer";
  }
}

async function main() {
  const missing = NAMES.filter((n) => !process.env[n]);
  console.log(missing.length ? `[live] not set: ${missing.join(", ")}` : "[live] all four settings are set");
  // The site trims these itself, so this is only worth tidying.
  const untidy = NAMES.filter((n) => process.env[n] && process.env[n] !== process.env[n]!.trim());
  if (untidy.length) console.warn(`[live] a space or line end was pasted with: ${untidy.join(", ")}`);
  if (app && appToken) console.log("[live] video service:", await accepted(`/apps/${app}/sessions/new`, appToken));
  if (turn && turnToken) console.log("[live] TURN:", await accepted(`/turn/keys/${turn}/credentials/generate-ice-servers`, turnToken, { ttl: 60 }));
}
main().catch(() => console.warn("[live] the check itself failed"));
