"use server";

import { act, audit, Problem, type Result } from "@/lib/actions";
import { startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/secrets";

export async function changePassword(_: Result, data: FormData) {
  return act([], data, async (me) => {
    const next = String(data.get("next") ?? "").slice(0, 200);
    if (!(await checkPassword(String(data.get("now") ?? "").slice(0, 200), me.passwordHash))) throw new Problem("Your current password isn't right.");
    if (next.length < 10) throw new Problem("Choose a password of at least 10 characters.");
    if (next !== data.get("again")) throw new Problem("The two new passwords are different.");
    await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } });
    // Signs out every other device, then keeps this one signed in.
    await db.authSession.deleteMany({ where: { userId: me.id } });
    await startSession(me.id);
    await audit(me.id, "PASSWORD_CHANGE");
    return { ok: "Password changed. Your other devices are signed out." };
  });
}
