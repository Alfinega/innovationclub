"use server";

import { revalidatePath } from "next/cache";
import { act, audit, Problem, type Result } from "@/lib/actions";
import { db } from "@/lib/db";

export async function addCompetition(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const startsOn = f.date("startsOn", "Start day");
    const endsOn = f.date("endsOn", "End day");
    if (endsOn < startsOn) throw new Problem("The end day comes before the start day.");
    const categories = [...new Set(f.text("categories", "At least one category", 1000).split("\n").map((c) => c.trim()).filter(Boolean))];
    const c = await db.competition.create({ data: { startsOn, endsOn, categories, name: f.text("name", "Name", 120, 3), stage: f.text("stage", "Stage", 60), feePerLearner: f.int("fee", "The fee", 0, 10_000_000), details: f.opt("details", 3000) } });
    await audit(me.id, "COMPETITION_ADD", { competitionId: c.id, name: c.name });
    revalidatePath("/dashboard/competitions");
    return { ok: "Added. Patrons can build their teams now." };
  });
}

export async function toggleCompetition(_: Result, data: FormData) {
  return act(["ADMIN"], data, async (me, f) => {
    const c = await db.competition.findUniqueOrThrow({ where: { id: f.text("competitionId", "Competition") } });
    await db.competition.update({ where: { id: c.id }, data: { open: !c.open } });
    await audit(me.id, c.open ? "COMPETITION_CLOSE" : "COMPETITION_OPEN", { competitionId: c.id });
    revalidatePath("/dashboard/competitions");
    return {};
  });
}
