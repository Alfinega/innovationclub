"use server";

import { revalidatePath } from "next/cache";
import { act, type Result } from "@/lib/actions";
import { db } from "@/lib/db";

export async function readAll(_: Result, data: FormData) {
  return act([], data, async (me) => {
    await db.notification.updateMany({ where: { userId: me.id, readAt: null }, data: { readAt: new Date() } });
    revalidatePath("/dashboard", "layout");
    return {};
  });
}
