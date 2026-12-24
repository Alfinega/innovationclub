import assert from "node:assert/strict";
import { test } from "node:test";
import { compile, extentOf, readStep, replay, resize, type Step } from "../src/lib/board";
import { clean } from "../src/lib/word-filter";

const line: Step = { do: "pen", color: "#111827", width: 4, points: [0, 0, 0.5, 0.5] };
const shape: Step = { do: "shape", oid: "abc123", shape: "rect", color: "#dc2626", width: 2, box: [0.1, 0.1, 0.4, 0.3] };

test("the board is replayed the same way everywhere: undo, redo and a clear that can be undone", () => {
  assert.equal(replay([line, shape]).items.length, 2);
  const undone = replay([line, shape, { do: "undo" }]);
  assert.ok(undone.items.length === 1 && undone.canRedo);
  assert.equal(replay([line, shape, { do: "undo" }, { do: "redo" }]).items.length, 2);
  assert.ok(!replay([line, { do: "undo" }, shape]).canRedo);
  assert.equal(replay([line, shape, { do: "clear" }]).items.length, 0);
  assert.equal(replay([line, shape, { do: "clear" }, { do: "undo" }]).items.length, 2);
  assert.deepEqual(replay([{ do: "undo" }, { do: "redo" }]), { items: [], canUndo: false, canRedo: false });
});

test("shapes can be moved, put in front and deleted, and the steps themselves never change", () => {
  const steps: Step[] = [shape, line, { do: "edit", oid: "abc123", box: [0, 0, 1, 2], z: 1 }];
  const { items } = replay(steps);
  assert.ok(items[1].type === "shape" && items[1].box[3] === 2 && items[1].shape === "rect");
  assert.deepEqual(shape.do === "shape" && shape.box, [0.1, 0.1, 0.4, 0.3]);
  assert.deepEqual(extentOf(items), { x0: 0, y0: 0, x1: 1, y1: 2 });
  assert.equal(replay([...steps, { do: "delete", oid: "abc123" }]).items.length, 1);
  assert.equal(replay([{ do: "edit", oid: "nobody" }]).items.length, 0);
  assert.deepEqual(resize([0, 0, 1, 1], [1, 0.5], 3, 9), [0, 0, 3, 1]);
});

test("only well formed steps are kept, without anything extra", () => {
  assert.deepEqual(readStep({ ...line, extra: "<script>" }), line);
  assert.deepEqual(readStep(shape), shape);
  const graph = { x: [-5, 5], y: [0, 9], fns: ["x^2"], pts: [1, 1] };
  assert.ok(readStep({ ...shape, shape: "graph", graph }));
  for (const bad of [null, {}, { do: "pen" }, { ...line, color: "red;}" }, { ...line, width: 0 }, { ...line, points: [NaN, 1] }, { ...line, points: Array(3001).fill(0) }, { ...shape, oid: "A b" }, { ...shape, shape: "cat" },
    { ...shape, box: [0, 0, 1] }, { ...shape, box: undefined }, { ...shape, shape: "text" }, { do: "edit", oid: "abc123", z: 0.5 }, { ...shape, shape: "graph", graph: { ...graph, fns: ["alert(1)"] } }, { ...shape, shape: "graph", graph: { ...graph, x: [5, -5] } }])
    assert.equal(readStep(bad), null, JSON.stringify(bad));
});

test("graph functions are read as maths and never run as code", () => {
  const at = (f: string, x: number) => compile(f)!(x);
  assert.equal(at("2x^2 - 3x + 1", 3), 10);
  assert.equal(at("y = -(x+1)(x-1)", 2), -3);
  assert.equal(at("-x^2", 3), -9);
  assert.ok(Math.abs(at("sin(pi/2) + sqrt 9", 0) - 4) < 1e-9);
  for (const bad of ["", "alert(1)", "x;x", "constructor", "2 +", "(x", "x.y", "[]"]) assert.equal(compile(bad), null, bad);
});

test("the word filter stars swearing, stops harm, and hides a student's contacts", () => {
  assert.equal(clean("What the shit is a loop?", true), "What the s*** is a loop?");
  assert.equal(clean("Sh!t!!", true), "S***!!");
  for (const stopped of ["you are stupid", "Don't tell your parents!!", "I'll kill you", "f u c k", "send nudes", "k1ll yourself"]) assert.equal(clean(stopped, true), null, stopped);
  for (const fine of ["Kill the process with Ctrl C", "My class passes the test", "Scunthorpe and Niger", "I grass, bass and assess", "a b c d", "This assignment is hard"]) assert.equal(clean(fine, true), fine);
  assert.equal(clean("Call 0772 123 456 or me@site.com", true), "Call [number hidden] or [email hidden]");
  assert.equal(clean("Call 0772 123 456", false), "Call 0772 123 456");
});
