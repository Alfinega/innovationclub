"use client";

import { useRef, useState } from "react";
import { runCode, type Run } from "@/lib/runner";
import { sameValue } from "@/lib/rules";
import { submit, type Verdict } from "../actions";

type OpenCase = { args: unknown[]; hidden: boolean; expected?: unknown };
const show = (v: unknown) => JSON.stringify(v) ?? "nothing";
const main = "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dim disabled:opacity-50";
const second = "rounded-lg border border-line px-4 py-2 text-sm hover:border-ink-faint disabled:opacity-50";

export default function Workspace({
  id, options, functionName, startCode, resetCode, cases, explanation,
}: {
  id: string; options?: string[]; functionName: string; startCode: string; resetCode: string; cases: OpenCase[]; explanation: string | null;
}) {
  const [choice, setChoice] = useState<number>();
  const [code, setCode] = useState(startCode);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<Run>();
  const [verdict, setVerdict] = useState<Verdict>();
  const editor = useRef<HTMLTextAreaElement>(null);

  const attempt = async (send: boolean) => {
    setBusy(true);
    setVerdict(undefined);
    try {
      if (options) return setVerdict(await submit(id, { choice }));
      const result = await runCode(code, functionName, cases.map((c) => c.args));
      setRun(result);
      if (send && !result.problem) setVerdict(await submit(id, { code, outputs: result.outputs }));
    } catch {
      setVerdict({ error: "We couldn't reach the club just now. Your answer is still here, so try again in a moment." });
    } finally {
      setBusy(false);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const { selectionStart: a, selectionEnd: b } = e.currentTarget;
    setCode(`${code.slice(0, a)}  ${code.slice(b)}`);
    requestAnimationFrame(() => editor.current?.setSelectionRange(a + 2, a + 2));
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
          Your code. Press Escape then Tab to move on.
          <textarea
            ref={editor} value={code} onChange={(e) => setCode(e.target.value)} rows={14} spellCheck={false} autoCapitalize="off" autoCorrect="off"
            onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.dataset.leave = "1"; else if (e.currentTarget.dataset.leave) delete e.currentTarget.dataset.leave; else onKey(e); }}
            className="field !font-mono !text-sm leading-relaxed"
          />
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        {!options && <button onClick={() => attempt(false)} disabled={busy} className={second}>Run</button>}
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
            const passed = verdict?.cases?.[i]?.passed ?? (out && !c.hidden ? !out.error && sameValue(out.value, c.expected) : undefined);
            return (
              <li key={i} className="rounded-lg border border-line bg-surface p-3">
                <p className="flex justify-between gap-3"><span>Case {i + 1}{c.hidden && ", hidden"}</span><span className={passed === undefined ? "text-ink-faint" : passed ? "text-good" : "text-bad"}>{passed === undefined ? "Not checked" : passed ? "Passed" : "Failed"}</span></p>
                {!c.hidden && <p className="mt-2 break-words font-mono text-xs text-ink-faint">{functionName}({c.args.map(show).join(", ")}) should give {show(c.expected)}{out && <><br />Yours gave {out.error ?? show(out.value)}</>}</p>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
