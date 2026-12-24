import assert from "node:assert/strict";
import { before, test } from "node:test";
import { loadPyodide } from "pyodide";
import { PYTHON_CODE } from "../content/python-challenges";
import { HARNESS, pythonText } from "../src/lib/python";
import { closeHint, judge, sameOutput, type RunOutput } from "../src/lib/rules";

type Reply = { logs: string[]; outputs: RunOutput[] | null; problem: string | null };
let run: (code: string, name: string, inputs: unknown[][]) => Reply;

before(async () => {
  const python = await loadPyodide();
  python.runPython(HARNESS);
  const go = python.globals.get("club_run");
  run = (code, name, inputs) => JSON.parse(go(code, name, JSON.stringify(inputs)));
});

for (const c of PYTHON_CODE) {
  test(`Python: the model answer passes "${c.title}", and the starting code does not`, () => {
    const mark = (code: string) => judge(c.cases, run(code, c.functionName, c.cases.map((x) => x.args)).outputs ?? [], !c.functionName);
    assert.deepEqual(mark(c.solution).map((r) => r.passed), c.cases.map(() => true));
    assert.ok(!mark(c.starterCode).every((r) => r.passed));
    assert.equal(run(c.starterCode, c.functionName, []).problem, null);
    assert.ok(c.cases.some((x) => !x.hidden) && c.cases.some((x) => x.hidden));
  });
}

const call = (code: string, ...inputs: unknown[]) => run(code, "f", inputs.length ? inputs.map((i) => [i]) : [[]]);
const program = (code: string, ...texts: string[]) => run(code, "", texts.map((t) => [t])).outputs!;

test("Python: mistakes give the line, the reason and a hint", () => {
  const cases: [string, RegExp][] = [
    ["def f(a):\n    return a + 'b'", /^Line 2: TypeError: .*Check for text where a number should be/],
    ["def f(a):\n    return b", /^Line 2: NameError: .*Check the spelling/],
    ["def f(a):\n    return [1][a]", /^Line 2: IndexError: /],
    ["def f(a):\n    return a / 0", /^Line 2: ZeroDivisionError: /],
    ["def f(a):\n    return f(a)", /RecursionError: .*Give it a case where it stops/],
    ["def f(a):\n    return {1, 2}", /set that can't be checked/],
    ["def f(a):\n    exit()", /called exit\(\)/],
    ["def f(a):\n    return input()", /^Line 2: EOFError: .*given its values/],
  ];
  for (const [code, reason] of cases) assert.match(call(code, 1).outputs![0].error!, reason);
  assert.match(call("def f(a)\n    return a", 1).problem!, /^Line 1: SyntaxError: .*missing colon/);
  assert.match(call("def f(a):\nreturn a", 1).problem!, /^Line 2: IndentationError: .*spaces at the start/);
  assert.match(call("def g():\n    pass").problem!, /function called f/);
  assert.match(program("import tkinter", "")[0].error!, /^Line 1: ModuleNotFoundError: .*none that open windows/);
});

test("Python: a program reads its lines, and the words in input() are not part of the answer", () => {
  assert.equal(program("a = int(input('First? '))\nb = int(input())\nprint(a + b)", "3\n4")[0].value, "7\n");
  assert.equal(program("import sys\nprint(sum(int(x) for x in sys.stdin))", "3\n4\n5")[0].value, "12\n");
  assert.equal(program("print(input() + '|')\nprint(input() + '|')", "a b \n")[0].value, "a b |\n");
  const [short] = program("print('before')\ninput()\ninput()", "one");
  assert.equal(short.value, "before\n");
  assert.match(short.error!, /^Line 3: EOFError: there is no more input. Your code called input\(\) more times/);
  assert.deepEqual(program("print(int(input()) * 2)", "1", "x", "3").map((o) => o.value), ["2\n", "", "6\n"]);
  assert.equal(program("def main():\n    print('ran')\nif __name__ == '__main__':\n    main()", "")[0].value, "ran\n");
  assert.equal(program("print('x', end='')\nexit()", "")[0].error, undefined);
});

test("Python: spaces at the end of lines and empty last lines don't matter, other spaces do", () => {
  assert.ok(sameOutput("a  \nb\r\n\n", "a\nb"));
  assert.ok(!sameOutput("a b", "a  b") && !sameOutput(" a", "a") && !sameOutput("a\n\nb", "a\nb"));
  assert.match(closeHint("total:5", "Total: 5")!, /capital letters or spaces/);
  assert.match(closeHint("5.0", "5.00")!, /decimal places/);
  assert.match(closeHint("Mean 2.3333333333333335", "Mean 2.33")!, /decimal places/);
  for (const [got, wanted] of [["Total: 6", "Total: 5"], ["5.1", "5.00"], ["5", "6.0"], ["", "5.00"], ["Total: 5 ", "Total: 5"]]) assert.equal(closeHint(got, wanted), null);
});

test("Python: long output is cut, and nothing is left over for the next run", () => {
  assert.deepEqual(call("print('hi')\ndef f():\n    print('there')").logs, ["hi", "there"]);
  assert.ok(call("def f():\n    for i in range(100000):\n        print(i)").logs.length <= 200);
  const long = String(program("print('x' * 1000000)", "")[0].value);
  assert.ok(long.length < 21000 && long.includes("the rest was cut"));
  program("import builtins, math, random\nsecret = 5\nbuiltins.print = None\nbuiltins.len = lambda x: 99\nopen('scores.txt', 'a').write('old')", "");
  assert.equal(program("import os\nprint(len('abc'), os.listdir())", "")[0].value, "3 []\n");
  assert.match(program("print(secret)", "")[0].error!, /NameError/);
  assert.equal(program("with open('s.txt', 'a') as f:\n    f.write('Achieng,81\\n')\nprint(open('s.txt').read())", "", "")[1].value, "Achieng,81\n\n");
});

test("Python: values are written the Python way", () => {
  assert.equal(call("def f():\n    return [True, None, 2.0]").outputs![0].shown, "[True, None, 2.0]");
  assert.equal(pythonText([true, null, "a", { b: 1.5 }]), '[True, None, "a", {"b": 1.5}]');
});
