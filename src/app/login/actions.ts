"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { startSession } from "@/lib/auth";
import { checkPassword, hashCode, hashPassword } from "@/lib/secrets";
import { safeNext } from "@/lib/rules";
import type { Result } from "@/lib/actions";

const TRIES = 8;
const LOCK_MINUTES = 15;
const WRONG = "That username and password don't match. Check both and try again.";
const LOCKED = `Too many wrong tries. Wait ${LOCK_MINUTES} minutes, then try again.`;

async function countFailure(user: { id: string; failedLogins: number }) {
  const failedLogins = user.failedLogins + 1;
  const lock = failedLogins >= TRIES;
  await db.user.update({
    where: { id: user.id },
    data: { failedLogins: lock ? 0 : failedLogins, lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : undefined },
  });
}

const find = (login: string) =>
  db.user.findFirst({ where: login.includes("@") ? { email: login } : { username: login } });

export async function signIn(_: Result, data: FormData): Promise<Result> {
  const login = String(data.get("login") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(data.get("password") ?? "").slice(0, 200);
  if (!login || !password) return { error: "Enter your username and password." };

  const user = await find(login);
  if (user?.lockedUntil && user.lockedUntil > new Date()) return { error: LOCKED };
  const right = await checkPassword(password, user?.passwordHash ?? null);
  if (!user || !right || !user.active) {
    if (user && !right) await countFailure(user);
    return { error: WRONG };
  }
  await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await startSession(user.id);
  redirect(safeNext(String(data.get("next") ?? "")));
}

export async function activate(_: Result, data: FormData): Promise<Result> {
  const login = String(data.get("login") ?? "").trim().toLowerCase().slice(0, 200);
  const code = String(data.get("code") ?? "").slice(0, 40);
  const password = String(data.get("password") ?? "").slice(0, 200);
  if (password.length < 10) return { error: "Choose a password of at least 10 characters." };
  if (password !== data.get("again")) return { error: "The two passwords are different. Type them again." };

  const user = await find(login);
  if (user?.lockedUntil && user.lockedUntil > new Date()) return { error: LOCKED };
  const right = user?.active && user.inviteHash === hashCode(code) && user.inviteExpiresAt! > new Date();
  if (!user || !right) {
    if (user) await countFailure(user);
    return { error: "That username and code don't match, or the code has run out. Ask your patron for a new one." };
  }
  // The old code is part of the condition, so one code can never be used twice at once.
  const used = await db.user.updateMany({
    where: { id: user.id, inviteHash: user.inviteHash },
    data: { passwordHash: await hashPassword(password), inviteHash: null, inviteExpiresAt: null, failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() },
  });
  if (!used.count) return { error: "That code has just been used." };
  await db.authSession.deleteMany({ where: { userId: user.id } });
  await startSession(user.id);
  redirect("/dashboard");
}
