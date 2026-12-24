export const DB_SCHEMA = "club";

function withSchema(url: string) {
  const u = new URL(url);
  u.searchParams.set("schema", DB_SCHEMA);
  return u.toString();
}

/**
 * The direct address for migrations. Neon's own variable comes first because
 * Neon rewrites it for each preview, so a preview migrates its own copy.
 * DIRECT_DATABASE_URL is fixed to the live database, so it is only used live.
 */
export function migrationUrl(env: Record<string, string | undefined> = process.env) {
  const live = !env.VERCEL_ENV || env.VERCEL_ENV === "production";
  const url = env.DATABASE_URL_UNPOOLED || (live ? env.DIRECT_DATABASE_URL : undefined) || env.DATABASE_URL;
  // `prisma generate` runs on install, before any database exists.
  return withSchema(url || "postgresql://localhost:5432/none");
}

const hostOf = (url?: string) => {
  try {
    // Neon's pooled and direct addresses differ only by "-pooler".
    return url ? new URL(url).hostname.replace("-pooler", "") : undefined;
  } catch {
    return undefined;
  }
};

/**
 * A preview may only change a database that is known not to be the live one.
 * DIRECT_DATABASE_URL always names the live database, so the two are compared,
 * and if either is missing the answer is no.
 */
export function mayMigrate(env: Record<string, string | undefined> = process.env) {
  if (env.VERCEL_ENV !== "preview") return true;
  const own = hostOf(env.DATABASE_URL_UNPOOLED);
  const used = hostOf(env.DATABASE_URL);
  const live = hostOf(env.DIRECT_DATABASE_URL);
  return Boolean(own && live && own !== live && used === own);
}
