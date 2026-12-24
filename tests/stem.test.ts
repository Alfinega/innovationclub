import assert from "node:assert/strict";
import { test } from "node:test";
import { STEM_QUIZZES } from "../content/stem-challenges";

// A second working for every answer, done without looking at the key, and by another method where numbers allow it.
const near = (n: number, places = 6) => Number(n.toFixed(places)).toLocaleString("en-US", { maximumFractionDigits: places });
const count = (n: number, test: (i: number) => boolean) => Array.from({ length: n }, (_, i) => i).filter(test).length;
const SECOND: Record<string, string> = {
  "boda-boda-speed": `${near((12 / 20) * 60)} km/h`, // km each minute, times 60
  "water-in-a-jerrycan": `${near(20 / 0.1)} N`, // 1 N lifts 0.1 kg
  "energy-from-a-charger": `${near(5 * (2 * 3600))} J`, // charge first: 7,200 C at 5 J each
  "two-resistors-side-by-side": `${near((6 * 3) / (6 + 3))} Ω`, // product over sum
  "balance-the-seesaw": `${near(2 * (300 / 400))} m`,
  "a-box-on-the-floor": `${near(120 / (30 * 20) * 10_000)} Pa`, // N for each cm², then m²
  "a-stone-from-the-cliff": `${near((() => { let t = 0, v = 0, s = 0; const d = 1e-5; while (s < 45) { v += 10 * d; s += v * d; t += d; } return t; })(), 2)} s`, // step by step
  "will-it-float": `It floats with ${near(100 * 240 / 300)}% of it under water`,
  "inside-a-sodium-atom": near(23 - 11),
  "balance-the-biogas": near((2 + 2 * 1) / 2),
  "mass-of-limestone": near(56 + 44), // CaO and CO₂ together
  "gas-from-limestone": `${near(5 - 5 * 56 / 100)} g`, // what is left after the CaO
  "how-strong-is-the-solution": `${near((4 * 4) / (23 + 16 + 1))} mol/dm³`, // 16 g in a whole dm³
  "energy-along-a-food-chain": `${near(10_000 / 10 ** 3)} kJ`,
  "two-carriers": `${count(4, (i) => (i & 1) === 1 && (i & 2) === 2)} in 4`,
  "tall-and-short-peas": near(120 * count(4, (i) => (i & 1) === 1) / 4),
  "a-shirt-on-sale": near(40_000 * 0.85),
  "the-third-angle": `${near(180 - (50 + 60))}°`,
  "two-fifths-of-the-class": near(45 * 0.4),
  "which-comes-first": near(6 + 4 + 4 + 4),
  "the-price-of-a-pen": near(count(9500, (p) => 3 * p + 5000 < 9500)),
  "a-ladder-on-the-wall": `${near(5 * Math.sin(Math.acos(3 / 5)))} m`,
  "the-sixth-test": near(66 + 5 * (66 - 64)), // the new mark makes up 2 for each old test
  "two-red-sweets": (() => { let both = 0, all = 0; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (a !== b) { all++; if (a < 4 && b < 4) both++; } return `${both / 6}/${all / 6}`; })(), // 12 of 90
  "savings-that-grow": near(200_000 * 1.1 ** 2, 2),
  "the-garden-plot": `${near((-3 + Math.sqrt(9 + 160)) / 2)} m`,
  "the-hot-spoon": "Conduction",
  "lightning-then-thunder": "Light travels much faster than sound",
  "lemon-and-litmus": "It turns red",
  "salt-out-of-sand": "Add water and stir, filter, evaporate",
  "why-iron-sheets-rust": "Both oxygen and water",
  "acid-meets-base": "Sodium chloride and water",
  "a-nail-in-blue-water": "A brown-red coat on the nail, and the blue gets paler",
  "where-leaves-make-food": "The chloroplast",
  "how-malaria-spreads": "By the bite of a female Anopheles mosquito",
  "away-from-the-heart": "Arteries",
  "iodine-on-cassava": "The cassava holds starch",
  "bubbles-from-a-water-plant": "Oxygen",
  "a-potato-in-salt-water": "It gets shorter and soft, because water leaves by osmosis",
  "breathing-hard-in-a-race": "To bring in more oxygen and remove more carbon dioxide",
};

test("every STEM answer agrees with its second working", () => {
  assert.equal(Object.keys(SECOND).length, STEM_QUIZZES.length);
  for (const q of STEM_QUIZZES) assert.equal(q.options[q.answer], SECOND[q.slug], q.slug);
});

test("STEM covers four subjects at three levels, and the right answer moves about", () => {
  for (const topic of ["Physics", "Chemistry", "Biology", "Maths"])
    for (const level of ["EASY", "MEDIUM", "HARD"]) assert.ok(STEM_QUIZZES.some((q) => q.title.startsWith(topic) && q.difficulty === level), `${topic} ${level}`);
  for (let i = 0; i < 4; i++) assert.ok(STEM_QUIZZES.filter((q) => q.answer === i).length >= 5);
});
