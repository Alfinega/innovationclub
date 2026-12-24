// The build Vercel runs. Each step stops the build if it fails.
import { spawnSync } from "node:child_process";
import { mayMigrate } from "../src/lib/database-url";

function run(command: string, ...args: string[]) {
  const { status } = spawnSync("npx", [command, ...args], { stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}

if (!process.env.DATABASE_URL) {
  console.error("[build] DATABASE_URL is missing. Add it for this environment in Vercel, then build again.");
  process.exit(1);
}
if (mayMigrate()) {
  run("prisma", "migrate", "deploy");
  run("tsx", "scripts/seed-content.ts");
  if (process.env.VERCEL_ENV === "preview") run("tsx", "scripts/seed-demo.ts");
} else {
  console.warn("[build] This preview has no database of its own, so migrations and starter lessons are skipped. Pages that need data will show an error.");
}
run("tsx", "scripts/check-live-keys.ts");
run("tsx", "scripts/python-files.ts");
run("next", "build");
// Temporary, taken out before release: one whole class against Cloudflare itself, in the preview only.
if (process.env.VERCEL_ENV === "preview" && mayMigrate()) {
  const clean = { PATH: process.env.PATH, HOME: "/tmp" } as unknown as NodeJS.ProcessEnv;
  spawnSync("sh", ["-c", "mkdir -p /tmp/try && cd /tmp/try && echo '{}' > package.json && npm i --ignore-scripts --no-audit --no-fund playwright@1.66.1 @sparticuz/chromium@158.0.1 2>&1 | tail -2"], { stdio: "inherit", env: clean });
  spawnSync("npx", ["tsx", "scripts/try-cloudflare.mts"], { stdio: "inherit", timeout: 330_000 });
}
