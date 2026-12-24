import type { RunOutput } from "./rules";

const LIMIT_MS = 3000;

// Takes the network and the stores away, so code a student pastes in can't act as them.
export const LOCKDOWN = `
for (const k of ["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","indexedDB","caches","BroadcastChannel","Worker","WebTransport"]) {
  for (let o = self; o; o = Object.getPrototypeOf(o)) try { delete o[k]; } catch {}
  try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch {}
}`;

// The student's code runs in a worker: away from the page, with no network,
// and it is stopped if it never ends.
const WORKER = `
${LOCKDOWN}
const post = self.postMessage.bind(self);
self.onmessage = ({ data: { code, name, inputs } }) => {
  const logs = [];
  const show = (v) => { try { return typeof v === "string" ? v : JSON.stringify(v); } catch { return String(v); } };
  const console = { log: (...a) => { if (logs.length < 200) logs.push(a.map(show).join(" ")); } };
  console.error = console.warn = console.info = console.log;
  let fn;
  try {
    fn = new Function("console", '"use strict";\\n' + code + "\\nreturn typeof " + name + ' === "function" ? ' + name + " : undefined;")(console);
  } catch (e) { return post({ logs, problem: String(e) }); }
  if (!fn) return post({ logs, problem: "Keep a function called " + name + " in your code." });
  const outputs = inputs.map((args) => {
    try { const value = fn(...structuredClone(args)); return JSON.parse(JSON.stringify({ value: value === undefined ? null : value })); }
    catch (e) { return { error: String(e) }; }
  });
  post({ logs, outputs });
};`;

export type Run = { outputs?: RunOutput[]; logs: string[]; problem?: string };

export function runCode(code: string, name: string, inputs: unknown[][]): Promise<Run> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER], { type: "text/javascript" }));
    const worker = new Worker(url);
    const finish = (run: Run) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(run);
    };
    const timer = setTimeout(() => finish({ logs: [], problem: "Your code ran for 3 seconds without finishing. Look for a loop that never ends." }), LIMIT_MS);
    worker.onmessage = (e) => finish(e.data);
    worker.onerror = (e) => finish({ logs: [], problem: e.message || "Your code could not run." });
    worker.postMessage({ code, name, inputs });
  });
}
