import assert from "node:assert/strict";
import { test } from "node:test";
import { LESSONS } from "../content/lessons";
import { ALL_QUIZZES, CODE } from "../content/challenges";
import { judge } from "../src/lib/rules";

const slugs = new Set(LESSONS.map((l) => l.slug));

test("every slug is used once and every lesson link exists", () => {
  assert.equal(slugs.size, LESSONS.length);
  const all = [...ALL_QUIZZES, ...CODE];
  assert.equal(new Set(all.map((c) => c.slug)).size, all.length);
  for (const c of all) assert.ok(!c.lesson || slugs.has(c.lesson), c.slug);
  for (let t = 1; t <= 6; t++) assert.ok(LESSONS.some((l) => l.trimester === t), `trimester ${t}`);
});

test("lesson code fences are closed", () => {
  for (const l of LESSONS) assert.equal((l.body.match(/^```/gm) ?? []).length % 2, 0, l.slug);
});

test("each quiz has one right answer among different choices", () => {
  for (const q of ALL_QUIZZES) {
    assert.ok(q.options[q.answer], q.slug);
    assert.equal(new Set(q.options).size, q.options.length, q.slug);
  }
});

for (const c of CODE.filter((x) => x.track === "JAVASCRIPT")) {
  test(`the model answer passes "${c.title}", and the starting code does not`, () => {
    const run = (code: string) => {
      const fn = new Function(`${code}\nreturn ${c.functionName};`)();
      return judge(c.cases, c.cases.map((x) => ({ value: fn(...structuredClone(x.args)) ?? null })));
    };
    assert.ok(run(c.solution).every((r) => r.passed));
    assert.ok(!run(c.starterCode).every((r) => r.passed));
    assert.ok(c.cases.some((x) => !x.hidden) && c.cases.some((x) => x.hidden));
  });
}
