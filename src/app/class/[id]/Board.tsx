"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Eraser, Hand, MousePointer2, Pencil, Redo2, Shapes, Trash2, Type, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import {
  COLOURS, ERASER, LABELS, LINE_GAP, MAX_POINTS, NEW_GRAPH, SHAPES, TEXT_FONT, compile, drawItem, extentOf, graphAt, handleAt, handles, niceStep, norm, pick, resize, sx, sy, textSize,
  type Box, type Graph, type Item, type Rect, type Screen, type Shape, type ShapeKind, type Step, type View,
} from "@/lib/board";

const MAX_ZOOM = 1000, MIN_ZOOM = 0.02;
const SIZES = [2, 4, 8, 16];
const HANDLE = "#1f5fe0";
const WHOLE: View = { z: 1, x: 0, y: 0 };

type Tool = "pen" | "eraser" | "select" | "hand" | "points" | ShapeKind;
/** What the finger or mouse is doing right now. */
type Act =
  | { is: "pen"; pts: number[] }
  | { is: "pan"; x: number; y: number; view: View; moved: boolean }
  | { is: "make"; shape: ShapeKind; x: number; y: number; at: [number, number] }
  | { is: "move"; it: Shape; at: [number, number]; x: number; y: number; moved: boolean }
  | { is: "resize"; it: Shape; h: [number, number] };

const wider = (b: Rect, m: number): Rect => ({ x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m });
const newId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);
/** Only as many decimals as the zoom needs, about half a pixel, so that steps stay small to send. */
const trim = (n: number, z: number) => { const q = 10 ** Math.min(12, Math.ceil(Math.log10(4000 * z))); return Math.round(n * q) / q; };
const within = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

const tool_ = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2 text-sm disabled:opacity-40";
const lit = (on: boolean) => (on ? "bg-brand text-white" : "hover:bg-surface-2");

function ToolButton({ on = false, label, ...rest }: { on?: boolean; label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-label={label} title={label} className={`${tool_} ${lit(on)}`} {...rest} />;
}

/**
 * The class's whiteboard. Staff draw: pen, eraser, shapes, text and graphs, which can be moved and changed
 * afterwards with Select. Everyone can zoom (pinch, Ctrl and scroll, or the buttons) and move around. The board is
 * white in the dark look too, as the colours are chosen for white. Adapted from EDUCOM's lessons.
 */
export default function Board({ items, canDraw, canUndo, canRedo, onStep, children }: {
  items: Item[]; canDraw: boolean; canUndo: boolean; canRedo: boolean; onStep(s: Step): void; children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState<string>(COLOURS.Black);
  const [width, setWidth] = useState(4);
  const [tool, setTool] = useState<Tool>(canDraw ? "pen" : "hand");
  const [menu, setMenu] = useState<"pen" | "shapes" | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [ghost, setGhost] = useState<{ oid: string; box: Box } | null>(null); // a shape being moved or resized
  const [preview, setPreview] = useState<Shape | null>(null); // a shape being drawn
  const [typing, setTyping] = useState<{ at: [number, number]; x: number; y: number; px: number; value: string; color: string; oid?: string } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, showView] = useState<View>(WHOLE);
  const viewNow = useRef(view);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; x: number; y: number; view: View } | null>(null);
  const act = useRef<Act | null>(null);

  const drawn = useMemo(() => extentOf(items), [items]);
  const sel = useMemo(() => (selected && (items.find((i) => i.type === "shape" && i.oid === selected) as Shape | undefined)) || null, [items, selected]);

  /** Every change of view goes through here, so nobody gets lost far from the drawing. */
  const setView = useCallback((n: View) => {
    const z = within(n.z), span = 1 / z, area = wider(drawn, 0.5);
    viewNow.current = { z, x: Math.min(area.x1 + span / 2, Math.max(area.x0 - span * 1.5, n.x)), y: Math.min(area.y1 + span / 2, Math.max(area.y0 - span * 1.5, n.y)) };
    showView(viewNow.current);
  }, [drawn]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const screen = (): Screen => ({ ...size, v: viewNow.current });
  const pen = () => { const ctx = canvas.current!.getContext("2d")!, r = window.devicePixelRatio || 1; ctx.setTransform(r, 0, 0, r, 0, 0); return ctx; };

  useEffect(() => {
    const c = canvas.current;
    if (!c || !size.w) return;
    const ratio = window.devicePixelRatio || 1;
    c.width = size.w * ratio; c.height = size.h * ratio;
    const ctx = pen(), s: Screen = { ...size, v: view };
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size.w, size.h);
    // Faint dots, about twelve across at any zoom, so that moving around shows.
    const span = 1 / view.z, step = niceStep(span, 12);
    ctx.fillStyle = "#dbe3ef";
    for (let x = Math.floor(view.x / step) * step; x < view.x + span; x += step)
      for (let y = Math.floor(view.y / step) * step; y < view.y + span; y += step) ctx.fillRect(sx(s, x) - 1, sy(s, y) - 1, 2, 2);
    for (const it of items) drawItem(ctx, ghost && it.type === "shape" && it.oid === ghost.oid ? { ...it, box: ghost.box } : it, s);
    if (preview) drawItem(ctx, preview, s);
    if (!sel || !canDraw || (tool !== "select" && tool !== "points")) return;
    const it = ghost?.oid === sel.oid ? { ...sel, box: ghost.box } : sel, r = norm(it.box);
    ctx.strokeStyle = HANDLE; ctx.lineWidth = 1; ctx.setLineDash([5, 4]);
    if (it.shape !== "line" && it.shape !== "arrow") ctx.strokeRect(sx(s, r.x0) - 4, sy(s, r.y0) - 4, sx(s, r.x1) - sx(s, r.x0) + 8, sy(s, r.y1) - sy(s, r.y0) + 8);
    ctx.setLineDash([]);
    if (tool === "select") for (const h of handles(it)) {
      const [x, y] = handleAt(it, s, h);
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 6, y - 6, 12, 12);
      ctx.lineWidth = 2; ctx.strokeRect(x - 6, y - 6, 12, 12);
    }
  }, [items, size, view, ghost, preview, sel, tool, canDraw]);

  const local = (x: number, y: number) => { const r = canvas.current!.getBoundingClientRect(); return [x - r.left, y - r.top] as const; };
  const boardAt = (cx: number, cy: number): [number, number] => {
    const [x, y] = local(cx, cy), v = viewNow.current;
    return [v.x + x / size.w / v.z, v.y + y / size.h / v.z];
  };
  /** Zooms, keeping the spot under the finger or the middle of the board where it is. */
  const zoomTo = (z: number, cx?: number, cy?: number) => {
    const v = viewNow.current, r = canvas.current!.getBoundingClientRect(), next = within(z);
    const fx = cx === undefined ? 0.5 : (cx - r.left) / r.width, fy = cy === undefined ? 0.5 : (cy - r.top) / r.height;
    setView({ z: next, x: v.x + fx / v.z - fx / next, y: v.y + fy / v.z - fy / next });
  };
  const fit = () => {
    const b = wider(drawn, 0.03), z = Math.min(1, 1 / (b.x1 - b.x0), 1 / (b.y1 - b.y0));
    setView({ z, x: (b.x0 + b.x1) / 2 - 0.5 / z, y: (b.y0 + b.y1) / 2 - 0.5 / z });
  };

  /** A line looks as thick on the screen at any zoom. */
  const lineFor = (w: number) => Number((w / viewNow.current.z).toPrecision(3));
  const penWidth = () => lineFor(tool === "eraser" ? width * 5 : width);
  const trimBox = (b: Box) => b.map((n) => trim(n, viewNow.current.z)) as Box;
  const change = (it: Shape, to: Omit<Extract<Step, { do: "edit" }>, "do" | "oid">) => onStep({ do: "edit", oid: it.oid, ...to });

  const saveText = () => {
    const t = typing, text = t?.value.trimEnd();
    setTyping(null);
    if (!t || !text?.trim()) return;
    const v = viewNow.current, need = textSize(text, t.px);
    const at = trimBox([t.at[0], t.at[1], t.at[0] + need.w / (size.w * v.z), t.at[1] + need.h / (size.h * v.z)]);
    if (t.oid) return onStep({ do: "edit", oid: t.oid, text, box: at });
    const oid = newId();
    onStep({ do: "shape", oid, shape: "text", color, width: lineFor(width), box: at, text });
    setSelected(oid); setTool("select");
  };
  const editText = (it: Shape) => {
    const s = screen(), r = norm(it.box), value = it.text ?? "";
    const px = (sy(s, r.y1) - sy(s, r.y0)) / (value.split("\n").length * LINE_GAP);
    setTyping({ at: [r.x0, r.y0], x: sx(s, r.x0), y: sy(s, r.y0), px: Math.max(8, Math.min(200, px)), value, color: it.color, oid: it.oid });
  };

  const startPinch = () => {
    const [a, b] = [...fingers.current.values()];
    pinch.current = b ? { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, view: viewNow.current } : null;
  };

  const down = (e: React.PointerEvent) => {
    canvas.current!.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setMenu(null);
    if (fingers.current.size > 1) { act.current = null; setGhost(null); setPreview(null); return startPinch(); }
    const pan = () => { act.current = { is: "pan", x: e.clientX, y: e.clientY, view: viewNow.current, moved: false }; };
    if (!canDraw || tool === "hand" || e.button !== 0) return pan();
    const at = boardAt(e.clientX, e.clientY), [px, py] = local(e.clientX, e.clientY);
    if (tool === "pen" || tool === "eraser") act.current = { is: "pen", pts: [...at] };
    else if (tool === "text") {
      if (typing) return; // the open text is saved as it loses the cursor
      e.preventDefault();
      setTyping({ at, x: px, y: py, px: 12 + width * 3, value: "", color });
    } else if (tool === "points") {
      // A tap in the chosen graph plots a point on the nearest half step of its grid.
      const r = sel?.shape === "graph" ? norm(sel.box) : null;
      if (!sel || !r || at[0] < r.x0 || at[0] > r.x1 || at[1] < r.y0 || at[1] > r.y1) return pan();
      const g = sel.graph ?? NEW_GRAPH, [gx, gy] = graphAt(sel, screen(), px, py);
      const near = (n: number, range: number) => { const half = niceStep(range, 20) / 2; return Number((Math.round(n / half) * half).toPrecision(8)); };
      change(sel, { graph: { ...g, pts: [...g.pts, near(gx, g.x[1] - g.x[0]), near(gy, g.y[1] - g.y[0])].slice(-200) } });
    } else if (tool === "select") {
      const reach = e.pointerType === "touch" ? 22 : 12;
      const h = sel && handles(sel).find((x) => { const [hx, hy] = handleAt(sel, screen(), x); return Math.abs(px - hx) <= reach && Math.abs(py - hy) <= reach; });
      if (h) { act.current = { is: "resize", it: sel, h }; return; }
      const hit = pick(items, screen(), px, py, reach / 2);
      setSelected(hit?.oid ?? null);
      if (!hit) return pan();
      act.current = { is: "move", it: hit, at, x: e.clientX, y: e.clientY, moved: false };
    } else act.current = { is: "make", shape: tool, x: e.clientX, y: e.clientY, at };
  };

  const moved = (a: Extract<Act, { is: "move" }>, x: number, y: number): Box => { const b = a.it.box, dx = x - a.at[0], dy = y - a.at[1]; return [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy]; };

  const move = (e: React.PointerEvent) => {
    if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = pinch.current, r = canvas.current!.getBoundingClientRect();
    if (g && fingers.current.size > 1) {
      const [a, b] = [...fingers.current.values()];
      const z = within((g.view.z * Math.hypot(a.x - b.x, a.y - b.y)) / g.dist), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      // The spot that was between the fingers stays between them.
      return setView({ z, x: g.view.x + (g.x - r.left) / r.width / g.view.z - (x - r.left) / r.width / z, y: g.view.y + (g.y - r.top) / r.height / g.view.z - (y - r.top) / r.height / z });
    }
    const a = act.current;
    if (!a) return;
    if (a.is === "pan") {
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 6) a.moved = true;
      return setView({ z: a.view.z, x: a.view.x - (e.clientX - a.x) / r.width / a.view.z, y: a.view.y - (e.clientY - a.y) / r.height / a.view.z });
    }
    const [x, y] = boardAt(e.clientX, e.clientY);
    if (a.is === "pen") {
      const p = a.pts;
      if (p.length >= MAX_POINTS || Math.hypot(x - p.at(-2)!, y - p.at(-1)!) < 0.003 / viewNow.current.z) return;
      p.push(x, y);
      drawItem(pen(), { type: "pen", color: tool === "eraser" ? ERASER : color, width: penWidth(), points: p.slice(-4), z: 0, n: 0 }, screen());
    } else if (a.is === "make") setPreview({ type: "shape", oid: "new", shape: a.shape, color, width: lineFor(width), box: [...a.at, x, y], ...(a.shape === "graph" && { graph: NEW_GRAPH }), z: 0, n: 0 });
    else if (a.is === "resize") setGhost({ oid: a.it.oid, box: resize(a.it.box, a.h, x, y) });
    else {
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 4) a.moved = true;
      if (a.moved) setGhost({ oid: a.it.oid, box: moved(a, x, y) });
    }
  };

  const up = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId);
    if (fingers.current.size > 1) return startPinch();
    pinch.current = null;
    const a = act.current;
    act.current = null;
    setGhost(null); setPreview(null);
    if (!a || a.is === "pan" || e.type !== "pointerup") return;
    const [x, y] = boardAt(e.clientX, e.clientY), v = viewNow.current;
    if (a.is === "pen") onStep({ do: "pen", color: tool === "eraser" ? ERASER : color, width: penWidth(), points: a.pts.map((n) => trim(n, v.z)) });
    else if (a.is === "resize") change(a.it, { box: trimBox(resize(a.it.box, a.h, x, y)) });
    else if (a.is === "move") { if (a.moved) change(a.it, { box: trimBox(moved(a, x, y)) }); }
    else {
      let b: Box = [...a.at, x, y];
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 10) {
        // A tap makes a shape of a ready size there. A graph is square on the screen.
        const graph = a.shape === "graph", side = Math.min(260, size.h * 0.8);
        const w = (graph ? side : 140) / 2 / (size.w * v.z), h = (graph ? side : 90) / 2 / (size.h * v.z);
        b = a.shape === "line" || a.shape === "arrow" ? [x - w, y + h, x + w, y - h] : [x - w, y - h, x + w, y + h];
      }
      const oid = newId();
      onStep({ do: "shape", oid, shape: a.shape, color, width: lineFor(width), box: trimBox(b), ...(a.shape === "graph" && { graph: NEW_GRAPH }) });
      setSelected(oid); setTool("select");
    }
  };

  // Ctrl and scroll zooms. A trackpad's two fingers move the board.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const wheel = (e: WheelEvent) => {
      const v = viewNow.current;
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); return zoomTo(v.z * Math.exp(-e.deltaY / 200), e.clientX, e.clientY); }
      if (!canDraw) return; // a student's scroll moves the page
      e.preventDefault();
      setView({ z: v.z, x: v.x + (e.shiftKey ? e.deltaY : e.deltaX) / c.clientWidth / v.z, y: v.y + (e.shiftKey ? 0 : e.deltaY) / c.clientHeight / v.z });
    };
    c.addEventListener("wheel", wheel, { passive: false });
    return () => c.removeEventListener("wheel", wheel);
  });

  // Ctrl+Z undoes, Ctrl+Shift+Z or Ctrl+Y redoes, Delete removes the chosen shape and Escape lets go of it.
  useEffect(() => {
    if (!canDraw) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || (e.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) {
        const step = k === "y" || (k === "z" && e.shiftKey) ? "redo" : k === "z" ? "undo" : null;
        if (step && (step === "undo" ? canUndo : canRedo)) { e.preventDefault(); onStep({ do: step }); }
      } else if (sel && (k === "delete" || k === "backspace")) { e.preventDefault(); onStep({ do: "delete", oid: sel.oid }); setSelected(null); }
      else if (k === "escape") setSelected(null);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [canDraw, canUndo, canRedo, onStep, sel]);

  const choose = (t: Tool) => { setTool(t); setMenu(null); if (t !== "select" && t !== "points") setSelected(null); };
  const colourTo = (c: string) => { setColor(c); if (sel && tool === "select") change(sel, { color: c }); else if (tool === "eraser" || tool === "hand") setTool("pen"); };
  const widthTo = (w: number) => { setWidth(w); if (sel && tool === "select") change(sel, { width: lineFor(w) }); };
  const making = SHAPES.find((x) => x === tool && x !== "text");
  const layers = items.map((i) => i.z);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface text-ink">
      <div role="toolbar" aria-label="Whiteboard" className="flex flex-wrap items-center gap-1 border-b border-line p-1">
        {canDraw && <>
          <ToolButton on={tool === "pen"} label="Pen" aria-pressed={tool === "pen"} onClick={() => choose("pen")}><Pencil aria-hidden size={18} /></ToolButton>
          <span className="relative">
            <ToolButton on={menu === "pen"} label="Colour and size" aria-expanded={menu === "pen"} onClick={() => setMenu(menu === "pen" ? null : "pen")}><span className="rounded-full border border-edge" style={{ width: 12 + width / 2, height: 12 + width / 2, background: color }} /></ToolButton>
            {menu === "pen" && <span className="absolute left-0 top-12 z-20 flex w-60 flex-col gap-2 rounded-xl border border-edge bg-surface p-2">
              <span className="flex">{Object.entries(COLOURS).map(([n, c]) => <button key={c} type="button" aria-label={n} aria-pressed={color === c} onClick={() => colourTo(c)} className={`grid size-11 place-items-center rounded-lg ${color === c ? "bg-surface-2 outline-2 outline-brand" : ""}`}><span className="size-7 rounded-full border border-edge" style={{ background: c }} /></button>)}</span>
              <span className="flex">{SIZES.map((w, i) => <button key={w} type="button" aria-label={["Thin", "Medium", "Thick", "Very thick"][i]} aria-pressed={width === w} onClick={() => widthTo(w)} className={`grid size-11 place-items-center rounded-lg ${width === w ? "bg-surface-2 outline-2 outline-brand" : ""}`}><span className="rounded-full bg-ink" style={{ width: w + 3, height: w + 3 }} /></button>)}</span>
            </span>}
          </span>
          <ToolButton on={tool === "eraser"} label="Eraser" aria-pressed={tool === "eraser"} onClick={() => choose("eraser")}><Eraser aria-hidden size={18} /></ToolButton>
          <span className="relative">
            <ToolButton on={Boolean(making) || menu === "shapes"} label="Shapes and graphs" aria-expanded={menu === "shapes"} onClick={() => setMenu(menu === "shapes" ? null : "shapes")}><Shapes aria-hidden size={18} />{making && LABELS[making]}</ToolButton>
            {menu === "shapes" && <span className="absolute left-0 top-12 z-20 grid w-56 grid-cols-2 gap-1 rounded-xl border border-edge bg-surface p-2">
              {SHAPES.filter((x) => x !== "text").map((x) => <button key={x} type="button" onClick={() => choose(x)} className={`${tool_} ${lit(tool === x)}`}>{LABELS[x]}</button>)}
            </span>}
          </span>
          <ToolButton on={tool === "text"} label="Text: tap the board and type" aria-pressed={tool === "text"} onClick={() => choose("text")}><Type aria-hidden size={18} /></ToolButton>
          <ToolButton on={tool === "select"} label="Select, to move or change a shape" aria-pressed={tool === "select"} onClick={() => choose("select")}><MousePointer2 aria-hidden size={18} /></ToolButton>
          <ToolButton on={tool === "hand"} label="Move around the board" aria-pressed={tool === "hand"} onClick={() => choose("hand")}><Hand aria-hidden size={18} /></ToolButton>
          <ToolButton label="Undo" disabled={!canUndo} onClick={() => onStep({ do: "undo" })}><Undo2 aria-hidden size={18} /></ToolButton>
          <ToolButton label="Redo" disabled={!canRedo} onClick={() => onStep({ do: "redo" })}><Redo2 aria-hidden size={18} /></ToolButton>
          <ToolButton label="Clear the board" disabled={!items.length} onClick={() => { setSelected(null); onStep({ do: "clear" }); }}><Trash2 aria-hidden size={18} /></ToolButton>
        </>}
        <span className="ml-auto flex items-center gap-1">
          <ToolButton label="Zoom out" onClick={() => zoomTo(view.z / 1.4)}><ZoomOut aria-hidden size={18} /></ToolButton>
          <ToolButton label="Zoom in" onClick={() => zoomTo(view.z * 1.4)}><ZoomIn aria-hidden size={18} /></ToolButton>
          <ToolButton label="Show the whole board" onClick={fit}>Fit</ToolButton>
        </span>
      </div>
      {/* The same shape on every screen, so a drawing lands in the same place for everyone. */}
      <div ref={box} className="relative aspect-video w-full bg-white">
        <canvas ref={canvas} role="img" aria-label={items.length ? "Whiteboard with drawings" : "Empty whiteboard"} className={`absolute inset-0 h-full w-full touch-none ${!canDraw || tool === "hand" ? "cursor-grab" : tool === "select" ? "" : tool === "text" ? "cursor-text" : "cursor-crosshair"}`}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onDoubleClick={(e) => {
            const [x, y] = local(e.clientX, e.clientY), hit = canDraw && tool === "select" ? pick(items, screen(), x, y, 6) : null;
            if (hit?.shape === "text") editText(hit);
            else if (!canDraw || tool === "hand") { if (viewNow.current.z > 1.2) fit(); else zoomTo(2.5, e.clientX, e.clientY); }
          }} />
        {typing && <textarea autoFocus value={typing.value} maxLength={500} aria-label="Text on the board" placeholder="Type, then Enter" rows={typing.value.split("\n").length}
          onChange={(e) => setTyping({ ...typing, value: e.target.value })} onBlur={saveText}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); saveText(); } else if (e.key === "Escape") { e.preventDefault(); setTyping(null); } }}
          className="absolute z-20 resize-none overflow-hidden border border-dashed border-brand bg-white/85 p-0 outline-none"
          style={{ left: typing.x, top: typing.y, fontSize: typing.px, lineHeight: LINE_GAP, fontFamily: TEXT_FONT, color: typing.color, minWidth: "6em", width: `${Math.max(6, ...typing.value.split("\n").map((l) => l.length + 2))}ch`, maxWidth: `calc(100% - ${typing.x}px)` }} />}
        {children}
      </div>
      {/* Under the board, so that choosing a shape never moves the board. */}
      {canDraw && sel && (tool === "select" || tool === "points") && <Chosen it={sel} points={tool === "points"} onPoints={() => setTool(tool === "points" ? "select" : "points")}
        onDelete={() => { onStep({ do: "delete", oid: sel.oid }); setSelected(null); }} onEditText={() => editText(sel)}
        onFront={() => change(sel, { z: Math.max(0, ...layers) + 1 })} onBack={() => change(sel, { z: Math.min(0, ...layers) - 1 })} onGraph={(graph) => change(sel, { graph })} />}
    </div>
  );
}

const plain = `${tool_} hover:bg-surface-2`;

/** The chosen shape: its order and removal, and for a graph its ranges, functions and points. */
function Chosen({ it, points, onPoints, onDelete, onEditText, onFront, onBack, onGraph }: {
  it: Shape; points: boolean; onPoints(): void; onDelete(): void; onEditText(): void; onFront(): void; onBack(): void; onGraph(g: Graph): void;
}) {
  const g = it.graph ?? NEW_GRAPH;
  const [fn, setFn] = useState(""), [bad, setBad] = useState(false);
  const range = (axis: "x" | "y", i: 0 | 1, value: string) => {
    const r: [number, number] = [...g[axis]];
    r[i] = Number(value);
    if (value && r[1] > r[0] && r[1] - r[0] < 1e9 && r[i] !== g[axis][i]) onGraph({ ...g, [axis]: r });
  };
  return (
    <div className="border-t border-line p-1 text-sm">
      <div className="flex flex-wrap items-center gap-1">
        <span className="px-2 font-medium">{LABELS[it.shape]}</span>
        {it.shape === "text" && <button type="button" onClick={onEditText} className={plain}>Edit text</button>}
        <button type="button" onClick={onFront} className={plain}>To front</button>
        <button type="button" onClick={onBack} className={plain}>To back</button>
        <button type="button" onClick={onDelete} className={`${plain} text-bad`}>Delete</button>
      </div>
      {it.shape === "graph" && (
        <div className="flex flex-wrap items-center gap-2 p-1">
          {(["x", "y"] as const).map((axis) => <span key={axis} className="flex items-center gap-1">{axis}
            {([0, 1] as const).map((i) => <input key={`${i}${g[axis][i]}`} type="number" step="any" defaultValue={g[axis][i]} aria-label={`${axis} ${i ? "to" : "from"}`} onBlur={(e) => range(axis, i, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} className="field !mt-0 !w-20" />)}
          </span>)}
          <form className="flex items-center gap-1" onSubmit={(e) => {
            e.preventDefault();
            const f = fn.replace(/^\s*y\s*=\s*/i, "").trim();
            if (!f) return;
            if (!compile(f)) return setBad(true);
            onGraph({ ...g, fns: [...g.fns, f].slice(-6) }); setFn("");
          }}>
            <span>y =</span>
            <input value={fn} onChange={(e) => { setFn(e.target.value); setBad(false); }} maxLength={80} aria-label="Function of x" aria-invalid={bad} placeholder="2x + 1" className="field !mt-0 !w-32" />
            <button className={plain}>Plot</button>
          </form>
          {g.fns.map((f, i) => <span key={`${f}${i}`} className="flex items-center rounded-lg bg-surface-2 pl-2">y = {f}<button type="button" aria-label={`Remove y = ${f}`} onClick={() => onGraph({ ...g, fns: g.fns.filter((_, j) => j !== i) })} className="min-h-11 min-w-11">×</button></span>)}
          <button type="button" aria-pressed={points} onClick={onPoints} className={`${tool_} ${lit(points)}`}>{points ? "Done adding points" : "Add points"}</button>
          {g.pts.length > 0 && <button type="button" onClick={() => onGraph({ ...g, pts: [] })} className={plain}>Clear points</button>}
          <p role="alert" className="w-full text-bad empty:hidden">{bad && "Use numbers, x, + - * / ^, brackets, and sin, cos, tan, sqrt, log, ln or abs."}</p>
        </div>
      )}
    </div>
  );
}
