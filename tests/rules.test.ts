import assert from "node:assert/strict";
import { test } from "node:test";
import { feeBalance, judge, percent, pointsFor, publicName, rank, safeNext, sameValue, slugify, webAddress, kampalaDay, streak, weeklyPoints } from "../src/lib/rules";
import { checkPassword, hashCode, hashPassword, newCode } from "../src/lib/secrets";
import { mayMigrate, migrationUrl } from "../src/lib/database-url";
import { kampala, kampalaField } from "../src/lib/format";

test("a quiz pays less for each wrong guess, code always pays in full", () => {
  assert.deepEqual([0, 1, 2, 9].map((n) => pointsFor("MEDIUM", "QUIZ", n)), [20, 10, 0, 0]);
  assert.equal(pointsFor("HARD", "CODE", 9), 30);
});

test("answers are compared by value", () => {
  assert.ok(sameValue({ a: [1, 2], b: null }, { b: null, a: [1, 2] }));
  assert.ok(sameValue(0.1 + 0.2, 0.3));
  for (const [a, b] of [["1", 1], [[], {}], [null, undefined], [[1], [1, 2]], [{ a: 1 }, { b: 1 }], [Number.NaN, 1]]) assert.ok(!sameValue(a, b));
});

test("missing, failed and hidden outputs are judged safely", () => {
  const cases = [{ args: [1], expected: 1 }, { args: [2], expected: 2, hidden: true }, { args: [3], expected: null }];
  assert.deepEqual(judge(cases, []).map((c) => c.passed), [false, false, false]);
  const seen = judge(cases, [{ value: 1 }, { value: 3 }, { error: "Error" }]);
  assert.deepEqual(seen.map((c) => c.passed), [true, false, false]);
  assert.ok(!JSON.stringify(seen[1]).includes("2"), "a hidden answer must not be sent back");
});

test("ranking: points first, then who got there first, equal rows share a place", () => {
  const row = (id: string, points: number, last: number) => ({ id, points, last, solved: 1 });
  const got = rank([row("late", 50, 9), row("top", 80, 5), row("early", 50, 2), row("twin", 50, 2), row("last", 10, 1)]);
  assert.deepEqual(got.map((r) => `${r.id}:${r.place}`), ["top:1", "early:2", "twin:2", "late:4", "last:5"]);
});

test("other students never see a full name", () => {
  assert.equal(publicName("Achieng Grace Okot"), "Achieng O.");
  assert.equal(publicName(" Kato "), "Kato");
});

test("cancelled payments don't count", () => {
  assert.equal(feeBalance({ amount: 150_000, payments: [{ amount: 50_000, cancelledAt: null }, { amount: 100_000, cancelledAt: new Date() }] }), 100_000);
  assert.equal(percent(1, 0), null);
});

test("only plain web addresses and pages of this site are accepted", () => {
  assert.equal(webAddress("javascript:alert(1)"), null);
  assert.equal(webAddress("data:text/html,x"), null);
  assert.equal(webAddress("https://example.com/a"), "https://example.com/a");
  assert.equal(safeNext("/dashboard/lessons/first-page"), "/dashboard/lessons/first-page");
  for (const bad of ["//evil.com", "https://evil.com", "/dashboard//evil.com/..", "/login", "/dashboard/../x", null]) assert.ok(safeNext(bad).startsWith("/dashboard") && !safeNext(bad).includes(".."));
  assert.equal(slugify("St. Mary's  High School"), "st-marys-high-school");
});

test("passwords and codes", async () => {
  const stored = await hashPassword("a long enough sentence");
  assert.ok(await checkPassword("a long enough sentence", stored));
  assert.ok(!(await checkPassword("a long enough sentencE", stored)));
  assert.ok(!(await checkPassword("", null)));
  assert.notEqual(stored, await hashPassword("a long enough sentence"));
  const code = newCode();
  assert.match(code, /^[A-HJKMNP-Z2-9]{5}-[A-HJKMNP-Z2-9]{5}$/);
  assert.equal(hashCode(code), hashCode(` ${code.toLowerCase().replace("-", " ")}`));
});

test("a preview never migrates the live database", () => {
  const live = "postgresql://u:p@live/db";
  const branch = "postgresql://u:p@branch/db";
  assert.match(migrationUrl({ VERCEL_ENV: "preview", DIRECT_DATABASE_URL: live, DATABASE_URL_UNPOOLED: branch }), /@branch\/db\?schema=club/);
  assert.doesNotMatch(migrationUrl({ VERCEL_ENV: "preview", DIRECT_DATABASE_URL: live }), /@live/);
  assert.match(migrationUrl({ VERCEL_ENV: "production", DIRECT_DATABASE_URL: live }), /@live/);
});

test("a preview only migrates a database that is known not to be live", () => {
  const live = "postgresql://u:p@ep-live.neon.tech/db";
  const own = "postgresql://u:p@ep-own.neon.tech/db";
  const pooled = "postgresql://u:p@ep-own-pooler.neon.tech/db";
  const env = { VERCEL_ENV: "preview", DIRECT_DATABASE_URL: live };
  assert.ok(mayMigrate({ ...env, DATABASE_URL_UNPOOLED: own, DATABASE_URL: pooled }));
  assert.ok(!mayMigrate({ ...env, DATABASE_URL_UNPOOLED: live, DATABASE_URL: live }));
  assert.ok(!mayMigrate({ ...env, DATABASE_URL_UNPOOLED: own, DATABASE_URL: live }));
  assert.ok(!mayMigrate({ ...env, DATABASE_URL: pooled }));
  assert.ok(!mayMigrate({ VERCEL_ENV: "preview", DATABASE_URL_UNPOOLED: own, DATABASE_URL: pooled }));
  assert.ok(mayMigrate({ VERCEL_ENV: "production", DATABASE_URL: live }));
});

test("form times are read as Kampala time", () => {
  assert.equal(kampala("2027-01-15T14:30")?.toISOString(), "2027-01-15T11:30:00.000Z");
  assert.equal(kampala("2027-01-15")?.toISOString(), "2027-01-14T21:00:00.000Z");
  assert.equal(kampalaField(new Date("2027-01-15T11:30:00Z")), "2027-01-15T14:30");
  assert.equal(kampala("2027-13-40"), null);
});

test("a streak counts days in a row in Kampala and lasts through the next day", () => {
  const days = ["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-11-30", "2026-12-01"];
  assert.deepEqual([streak(days, "2026-12-22").now, streak(days, "2026-12-23").now, streak(days, "2026-12-24").now], [3, 3, 0]);
  assert.equal(streak(days, "2026-12-24").best, 4);
  assert.equal(streak(["2026-11-30", "2026-12-01"], "2026-12-01").now, 2);
  assert.deepEqual(streak([], "2026-12-24"), { now: 0, best: 0, today: false, lastSeven: ["18", "19", "20", "21", "22", "23", "24"].map((d) => ({ day: `2026-12-${d}`, done: false })) });
  assert.equal(kampalaDay(new Date("2026-12-23T21:00:00Z")), "2026-12-24");
  assert.equal(kampalaDay(new Date("2026-12-23T20:59:59Z")), "2026-12-23");
});

test("weekly points start on Monday and drop what is older", () => {
  const at = (t: string, points: number) => ({ points, solvedAt: new Date(t) });
  const rows = weeklyPoints([at("2026-12-20T20:59:00Z", 10), at("2026-12-20T21:00:00Z", 20), at("2026-12-24T09:00:00Z", 30), at("2026-01-01T09:00:00Z", 99)], "2026-12-24", 3);
  assert.deepEqual(rows, [{ start: "2026-12-07", points: 0 }, { start: "2026-12-14", points: 10 }, { start: "2026-12-21", points: 50 }]);
});
