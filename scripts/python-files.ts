// Copies Python for the browser from node_modules to public/python, where the site serves it itself.
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PYTHON_BUILD, PYTHON_FILES, PYTHON_PART, PYTHON_SIZES, pythonParts } from "../src/lib/python";

const from = join("node_modules", "pyodide");
const { version } = JSON.parse(readFileSync(join(from, "package.json"), "utf8"));
const changed = Object.entries(PYTHON_SIZES).filter(([file, size]) => statSync(join(from, file)).size !== size);
if (version !== PYTHON_BUILD || changed.length) {
  console.error(`[python] pyodide is now ${version}. Update PYTHON_BUILD and PYTHON_SIZES in src/lib/python.ts to match.`);
  process.exit(1);
}
rmSync(join("public", "python"), { recursive: true, force: true });
const to = join("public", "python", version);
mkdirSync(to, { recursive: true });
for (const file of PYTHON_FILES) copyFileSync(join(from, file), join(to, file));
for (const [file, size] of Object.entries(PYTHON_SIZES)) {
  const bytes = readFileSync(join(from, file));
  pythonParts(file, size).forEach((part, i) => writeFileSync(join(to, part.name), bytes.subarray(i * PYTHON_PART, i * PYTHON_PART + part.size)));
}
console.log(`[python] ${version} is ready in ${to}`);
