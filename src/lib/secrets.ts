import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, COST, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

export async function checkPassword(password: string, stored: string | null) {
  // Without a stored hash the same work is done anyway, so the time taken
  // does not tell anyone whether a username exists.
  const [, salt, key] = (stored ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$").split("$");
  const wanted = Buffer.from(key ?? "", "base64");
  const got = await derive(password, Buffer.from(salt, "base64"));
  return wanted.length === got.length && timingSafeEqual(wanted, got);
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

// No 0, O, 1, I or L: students copy these codes from paper.
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newCode() {
  const raw = Array.from({ length: 10 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}

export const hashCode = (code: string) => sha256(code.toUpperCase().replace(/[^A-Z0-9]/g, ""));
