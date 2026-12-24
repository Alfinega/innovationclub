import { buildHill, feet, lookAt, STAND, STEP } from "./model";

const VERTEX = `
attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute float t;
uniform mat4 cam; uniform vec2 turn; uniform vec4 move; uniform float now;
varying vec3 v;
vec3 spin(vec3 a, float r) { float s = sin(r), k = cos(r); return vec3(a.x * k + a.z * s, a.y, a.z * k - a.x * s); }
void main() {
  vec3 at = spin(spin(p, move.w) + move.xyz, turn.x), face = spin(spin(n, move.w), turn.x);
  float sun = max(0.0, dot(face, normalize(vec3(-0.45, 0.75, 0.62))));
  vec3 lit = c * (0.6 + 0.46 * sun) + vec3(0.0, 0.012, 0.03) * face.y;
  float away = t < 0.0 ? 0.0 : min(1.0, abs(t - now));
  v = mix(lit, vec3(0.70, 0.78, 0.86), away * 0.34);
  gl_Position = cam * vec4(at, 1.0);
}`;
const FRAGMENT = `precision mediump float; varying vec3 v; void main() { gl_FragColor = vec4(v, 1.0); }`;

const ease = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** A camera in front of the hill, looking down a little at a point on its middle line. Backs away until the whole hill fits. */
function camera(aspect: number, height: number) {
  const tilt = 0.42, zoom = 1 / Math.tan(0.24), away = Math.max((4.35 * zoom) / aspect, 3.85 * zoom), near = 2, far = 60;
  const s = Math.sin(tilt), c = Math.cos(tilt), a = (far + near) / (near - far), b = (2 * far * near) / (near - far);
  return new Float32Array([
    zoom / aspect, 0, 0, 0,
    0, zoom * c, a * s, -s,
    0, -zoom * s, a * c, -c,
    0, -zoom * c * height, b - a * (height * s + away), height * s + away,
  ]);
}

/**
 * Draws the hill and returns the way to move it. It draws only while something is moving, so a page left open costs nothing.
 * Throws where 3D is missing or would have to be done by the main processor.
 */
export function startHill(canvas: HTMLCanvasElement, { from = 0, soft = false, onLost = () => {} } = {}) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, failIfMajorPerformanceCaveat: !soft, powerPreference: "low-power", preserveDrawingBuffer: soft });
  if (!gl) throw new Error("No 3D here");
  const program = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "3D did not start");
  gl.useProgram(program);

  const model = buildHill();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, model.points, gl.STATIC_DRAW);
  ([["p", 3, 0], ["n", 3, 3], ["c", 3, 6], ["t", 1, 9]] as const).forEach(([name, size, at]) => {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, 40, at * 4);
  });
  const [cam, turn, move, now] = ["cam", "turn", "move", "now"].map((name) => gl.getUniformLocation(program, name));
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);

  /** view: the terrace facing the visitor. walk: the terrace the student stands on. Both slide between whole numbers. */
  let target = from, view = from, walk = from, frame = 0, moving = false;

  function draw() {
    if (!gl) return;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * sharp), h = Math.round(canvas.clientHeight * sharp);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(cam, false, camera(w / h, lookAt(view)));
    gl.uniform2f(turn, -view * STEP, 0);
    gl.uniform1f(now, view);
    gl.uniform4f(move, 0, 0, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, model.hill);
    const angle = walk * STEP + STAND, [x, y, z] = feet(angle), step = walk % 1;
    gl.uniform4f(move, x, y + (step ? Math.abs(Math.sin(walk * 22)) * 0.09 : 0), z, angle + (step ? (Math.sign(target - walk) * Math.PI) / 2.6 : 0));
    gl.drawArrays(gl.TRIANGLES, model.hill, model.student);
  }

  function run(ms: number, change: (k: number) => void) {
    cancelAnimationFrame(frame);
    moving = true;
    let start = 0, last = 0, slow = 0;
    const tick = (time: number) => {
      start ||= time;
      // A phone that can't keep up gets the last picture at once instead of a jerky film.
      if (last && time - last > 90) slow++;
      last = time;
      const k = slow > 4 ? 1 : Math.min(1, (time - start) / ms);
      change(ease(k));
      moving = k < 1;
      draw();
      if (moving) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  const resized = new ResizeObserver(() => { if (!moving) draw(); });
  resized.observe(canvas);
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(frame); onLost(); };
  canvas.addEventListener("webglcontextlost", lost);
  draw();

  return {
    /** One look round from demo day at the top to where a new student begins. */
    open() {
      const first = walk;
      run(3400, (k) => { view = mix(5, first, k); });
    },
    go(next: number) {
      const v = view, w = walk;
      target = next;
      run(700 + 550 * Math.abs(next - w), (k) => { view = mix(v, next, k); walk = k === 1 ? next : mix(w, next, k); });
    },
    stop() {
      cancelAnimationFrame(frame);
      resized.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
