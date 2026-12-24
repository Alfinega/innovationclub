import "server-only";
import type { Prisma, Role } from "@prisma/client";
import { unstable_rethrow } from "next/navigation";
import { db } from "./db";
import { requireUser, type Me } from "./auth";
import { kampala } from "./format";
import { webAddress } from "./rules";

export type Result = { ok?: string; error?: string; code?: { username: string; code: string }[] };

/** A mistake the person can fix. Its message is shown to them as it is. */
export class Problem extends Error {}

/** Reads form fields and turns bad input into a Problem. */
export class Fields {
  constructor(private data: FormData) {}
  opt(name: string, max = 200) {
    const value = String(this.data.get(name) ?? "").trim();
    if (value.length > max) throw new Problem(`Keep "${name}" under ${max} characters.`);
    return value || null;
  }
  text(name: string, label: string, max = 200, min = 1) {
    const value = this.opt(name, max);
    if (!value || value.length < min) throw new Problem(`${label} is needed.`);
    return value;
  }
  int(name: string, label: string, min: number, max: number) {
    const value = Number(String(this.data.get(name) ?? "").replaceAll(",", "") || NaN);
    if (!Number.isInteger(value) || value < min || value > max)
      throw new Problem(`${label} must be a whole number from ${min.toLocaleString("en")} to ${max.toLocaleString("en")}.`);
    return value;
  }
  date(name: string, label: string) {
    const value = kampala(String(this.data.get(name) ?? ""));
    if (!value) throw new Problem(`${label} needs a date.`);
    return value;
  }
  one<T extends string>(name: string, label: string, choices: readonly T[]) {
    const value = String(this.data.get(name) ?? "") as T;
    if (!choices.includes(value)) throw new Problem(`Choose ${label}.`);
    return value;
  }
  link(name: string, label: string) {
    const raw = this.opt(name, 500);
    if (!raw) return null;
    const url = webAddress(raw);
    if (!url) throw new Problem(`${label} must be a web address that starts with https://`);
    return url;
  }
  yes(name: string) {
    return this.data.get(name) === "on";
  }
}

/** Wraps a form action: checks who is asking, then runs it and reports problems in plain words. */
export async function act(roles: Role[], data: FormData, run: (me: Me, f: Fields) => Promise<Result>): Promise<Result> {
  const me = await requireUser(...roles);
  try {
    return await run(me, new Fields(data));
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof Problem) return { error: err.message };
    if ((err as { code?: string }).code === "P2002") return { error: "That already exists." };
    console.error("[action]", err);
    return { error: "Something went wrong and nothing was saved. Please try again." };
  }
}

export const audit = (userId: string | null, action: string, detail?: Prisma.InputJsonObject) =>
  db.auditLog.create({ data: { userId, action, detail } });

export async function notify(userIds: (string | null | undefined)[], title: string, href?: string, body?: string) {
  const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  if (ids.length) await db.notification.createMany({ data: ids.map((userId) => ({ userId, title, href, body })) });
}
