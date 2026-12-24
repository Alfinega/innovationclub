import "server-only";
import { db } from "./db";
import { hashCode, newCode } from "./secrets";
import { slugify } from "./rules";

const CODE_DAYS = 14;

/** A one-time code replaces a shared starting password: it works once, for one person. */
export function freshInvite() {
  const code = newCode();
  return { code, data: { inviteHash: hashCode(code), inviteExpiresAt: new Date(Date.now() + CODE_DAYS * 86400_000) } };
}

export async function freeUsername(name: string) {
  const parts = slugify(name).split("-").filter(Boolean);
  const base = (parts.length > 1 ? `${parts[0]}.${parts[parts.length - 1]}` : parts[0] || "member").slice(0, 24);
  const taken = new Set(
    (await db.user.findMany({ where: { username: { startsWith: base } }, select: { username: true } })).map((u) => u.username),
  );
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}${n}`)) n++;
  return `${base}${n}`;
}
