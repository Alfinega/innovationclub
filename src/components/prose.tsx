import type { ReactNode } from "react";

// Lesson text uses a small part of Markdown. It becomes page elements, never raw HTML,
// so nothing written in a lesson can run as code.
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("`") && part.length > 2) return <code key={i} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em]">{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.length > 4) return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
    return part;
  });
}

export default function Prose({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  // Odd pieces are the insides of ``` fences.
  text.replaceAll("\r\n", "\n").split(/^```.*\n?/m).forEach((piece, n) => {
    if (n % 2) {
      blocks.push(<pre key={n} className="overflow-x-auto rounded-lg border border-line bg-surface-2 p-4 font-mono text-sm">{piece.replace(/\n$/, "")}</pre>);
      return;
    }
    piece.split(/\n{2,}/).forEach((raw, i) => {
      const block = raw.trim();
      const key = `${n}-${i}`;
      if (!block) return;
      const lines = block.split("\n");
      if (block.startsWith("## ")) blocks.push(<h2 key={key} className="pt-3 font-display text-lg font-bold text-ink">{inline(block.slice(3))}</h2>);
      else if (lines.every((l) => /^- /.test(l))) blocks.push(<ul key={key} className="list-disc space-y-1.5 pl-5">{lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>);
      else if (lines.every((l) => /^\d+\. /.test(l))) blocks.push(<ol key={key} className="list-decimal space-y-1.5 pl-5">{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\. /, ""))}</li>)}</ol>);
      else blocks.push(<p key={key} className="whitespace-pre-line">{inline(block)}</p>);
    });
  });
  return <div className="space-y-4 leading-relaxed text-ink-muted">{blocks}</div>;
}
