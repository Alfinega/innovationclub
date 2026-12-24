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
