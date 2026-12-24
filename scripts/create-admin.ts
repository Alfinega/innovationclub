import { db } from "../src/lib/db";
import { hashCode, newCode } from "../src/lib/secrets";

// npm run admin:create -- "Full Name" username
// Prints a one-time code. The person enters it at /activate and chooses their own password.
async function main() {
  const [name, username] = process.argv.slice(2);
  if (!name || !/^[a-z0-9.]{3,30}$/.test(username ?? "")) throw new Error('Use: npm run admin:create -- "Full Name" username');
  const code = newCode();
  const invite = { inviteHash: hashCode(code), inviteExpiresAt: new Date(Date.now() + 14 * 86400_000), active: true };
  const existing = await db.user.findUnique({ where: { username } });
  if (existing && existing.role !== "ADMIN") throw new Error("That username belongs to someone who is not an admin.");
  await db.user.upsert({ where: { username }, update: invite, create: { ...invite, name, username, role: "ADMIN" } });
  await db.auditLog.create({ data: { action: "ADMIN_CODE", detail: { username } } });
  console.log(`Username ${username}, one-time code ${code}, good for 14 days.`);
}
main().then(() => db.$disconnect(), (err) => { console.error(err.message); process.exit(1); });
