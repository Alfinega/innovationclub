"use client";

import { useEffect, useRef, useState } from "react";
import { PYTHON_MEGABYTES, pythonText } from "@/lib/python";
import { pythonIsHere, runPython, warmPython } from "@/lib/python-runner";
import { runCode, type Run } from "@/lib/runner";
import { closeHint, sameOutput, sameValue } from "@/lib/rules";
import { Bar } from "@/components/ui";
import { submit, type Verdict } from "../actions";

type OpenCase = { args: unknown[]; hidden: boolean; expected?: unknown };
const json = (v: unknown) => JSON.stringify(v) ?? "nothing";
const main = "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dim disabled:opacity-50";
const second = "rounded-lg border border-line px-4 py-2 text-sm hover:border-ink-faint disabled:opacity-50";

const Lines = ({ name, text }: { name: string; text: unknown }) => (
  <div><dt>{name}</dt><dd><pre className="mt-1 max-h-48 overflow-auto rounded bg-surface-2 p-2 font-mono text-ink-muted">{String(text)}</pre></dd></div>
);

export default function Workspace({
  id, options, python, functionName, startCode, resetCode, cases, explanation,
}: {
  id: string; options?: string[]; python: boolean; functionName: string; startCode: string; resetCode: string; cases: OpenCase[]; explanation: string | null;
}) {
  const [choice, setChoice] = useState<number>();
  const [code, setCode] = useState(startCode);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<Run>();
  const [verdict, setVerdict] = useState<Verdict>();
  // How much of Python has arrived, from 0 to 1. Undefined when nothing is on its way.
  const [arrived, setArrived] = useState<number>();
  const [firstTime, setFirstTime] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const show = python ? pythonText : json;
  // A program reads input and prints. Otherwise the student writes one function.
  const program = python && !functionName;
  const same = program ? sameOutput : sameValue;
  const indent = python ? "    " : "  ";

  useEffect(() => {
    if (python) pythonIsHere().then((here) => (here ? warmPython() : setFirstTime(true)));
  }, [python]);

  // Code that fills the memory can take the whole tab down with it. What was typed is kept until the run ends, and put back after a crash.
  const kept = `code-${id}`;
  useEffect(() => {
    const lost = sessionStorage.getItem(kept);
    if (lost === null) return;
    sessionStorage.removeItem(kept);
    Promise.resolve().then(() => {
      setCode(lost);
      setVerdict({ error: "Your last run stopped this page, most often by filling the memory. Your code is back. Look for a list that grows too big." });
    });
  }, [kept]);

  const attempt = async (send: boolean) => {
    if (!options) sessionStorage.setItem(kept, code);
    setBusy(true);
    setVerdict(undefined);
    try {
      if (options) return setVerdict(await submit(id, { choice }));
      const inputs = cases.map((c) => c.args);
      const result = python ? await runPython(code, functionName, inputs, setArrived) : await runCode(code, functionName, inputs);
      setArrived(undefined);
      if (python) pythonIsHere().then((here) => setFirstTime(!here));
      setRun(result);
      if (send && !result.problem) setVerdict(await submit(id, { code, outputs: result.outputs }));
    } catch {
      setVerdict({ error: "We couldn't reach the club just now. Your answer is still here, so try again in a moment." });
    } finally {
      sessionStorage.removeItem(kept);
      setArrived(undefined);
      setBusy(false);
    }
  };

  /** Types text at the cursor at once, so fast typing never lands in the wrong place, and Undo still works. */
  const type = (text: string) => {
    const box = editor.current!;
    box.focus();
    if (document.execCommand("insertText", false, text)) return;
    box.setRangeText(text, box.selectionStart, box.selectionEnd, "end");
    setCode(box.value);
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      type(indent);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      // Spaces are hard to type on a phone, and in Python they carry meaning.
      e.preventDefault();
      const line = code.slice(0, e.currentTarget.selectionStart).split("\n").pop()!;
      type("\n" + line.match(/^ */)![0] + ((python ? /:\s*(#.*)?$/ : /[{([]\s*$/).test(line) ? indent : ""));
    }
  };

  return (
    <div className="space-y-4">
      {options ? (
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm text-ink-faint">Choose one answer</legend>
          {options.map((o, i) => (
            <label key={i} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${choice === i ? "border-brand bg-brand/10" : "border-line bg-surface"}`}>
              <input type="radio" name="choice" checked={choice === i} onChange={() => setChoice(i)} className="mt-0.5 accent-brand" />
              <span className="whitespace-pre-wrap font-mono">{o}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <label className="block text-sm text-ink-faint">
          Your {python ? "Python" : "JavaScript"} code. Press Escape then Tab to move on.
          <textarea
            ref={editor} value={code} onChange={(e) => setCode(e.target.value)} rows={14} spellCheck={false} autoCapitalize="off" autoCorrect="off"
            onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.dataset.leave = "1"; else if (e.currentTarget.dataset.leave) delete e.currentTarget.dataset.leave; else onKey(e); }}
            className="field !font-mono !text-sm leading-relaxed"
          />
        </label>
      )}

      {python && firstTime && arrived === undefined && <p className="text-sm text-ink-faint">Your first run downloads Python, about {PYTHON_MEGABYTES} MB. After that it stays on this device.</p>}
      {arrived !== undefined && (
        <div className="space-y-2 text-sm text-ink-faint">
          <p>{arrived < 1 ? `Getting Python, ${Math.floor(arrived * 100)}%. You can keep writing while it comes.` : "Starting Python"}</p>
          <Bar value={Math.floor(arrived * 100)} label="Getting Python" />
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {!options && <button onClick={() => attempt(false)} disabled={busy} className={second}>Run</button>}
        {!options && <button onClick={() => type(indent)} className={second}>Indent</button>}
        <button onClick={() => attempt(true)} disabled={busy || (options && choice === undefined)} className={main}>{busy ? "Checking…" : "Submit"}</button>
        {!options && <button onClick={() => window.confirm("Clear your code and start again?") && setCode(resetCode)} disabled={busy} className={second}>Start again</button>}
      </div>

      <div aria-live="polite" className="space-y-3 text-sm">
        {verdict?.error && <p className="rounded-lg border border-bad/40 bg-bad/10 p-3 text-bad">{verdict.error}</p>}
        {verdict?.correct && <p className="rounded-lg border border-good/40 bg-good/10 p-3 text-good">{verdict.already ? "Correct again. You already have the points for this one." : verdict.points ? `Correct. You earned ${verdict.points} points.` : "Correct. A quiz gives no points after the second try, but you know it now."}</p>}
        {verdict?.correct === false && <p className="rounded-lg border border-bad/40 bg-bad/10 p-3 text-bad">Not yet. {options ? "Read the question once more and try again." : "Look at the first case that failed."}</p>}
        {(verdict?.explanation ?? explanation) && <p className="rounded-lg border border-line bg-surface p-3 text-ink-muted">{verdict?.explanation ?? explanation}</p>}
        {run?.problem && <p className="rounded-lg border border-bad/40 bg-bad/10 p-3 font-mono text-bad">{run.problem}</p>}
        {run && run.logs.length > 0 && <div className="rounded-lg border border-line bg-surface-2 p-3"><p className="mb-1 text-xs text-ink-faint">What your code printed</p><pre className="max-h-48 overflow-auto font-mono">{run.logs.join("\n")}</pre></div>}
      </div>

      {!options && (
        <ol className="space-y-2 text-sm">
          {cases.map((c, i) => {
            const out = run?.outputs?.[i];
            // A hidden case is judged by the server only, after Submit.
            const passed = verdict?.cases?.[i]?.passed ?? (out && !c.hidden ? !out.error && same(out.value, c.expected) : undefined);
            const hint = program && out && !out.error && !c.hidden && !passed ? closeHint(out.value, c.expected) : null;
            return (
              <li key={i} className="rounded-lg border border-line bg-surface p-3">
                <p className="flex justify-between gap-3"><span>Case {i + 1}{c.hidden && ", hidden"}</span><span className={passed === undefined ? "text-ink-faint" : passed ? "text-good" : "text-bad"}>{passed === undefined ? "Not checked" : passed ? "Passed" : "Failed"}</span></p>
                {!c.hidden && !program && <p className="mt-2 break-words font-mono text-xs text-ink-faint">{functionName}({c.args.map(show).join(", ")}) should give {show(c.expected)}{out && <><br />{out.error ? <span className="text-bad">{out.error}</span> : <>Yours gave {out.shown ?? show(out.value)}</>}</>}</p>}
                {!c.hidden && program && (
                  <dl className="mt-2 space-y-2 text-xs text-ink-faint">
                    {c.args[0] !== "" && <Lines name="Input" text={c.args[0]} />}
                    <Lines name="Should print" text={c.expected} />
                    {out && <Lines name="Yours printed" text={out.shown || "Nothing"} />}
                    {out?.error && <div><dt>What went wrong</dt><dd className="mt-1 break-words font-mono text-bad">{out.error}</dd></div>}
                    {hint && <div><dt className="sr-only">Hint</dt><dd className="text-gold">{hint}</dd></div>}
                  </dl>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
