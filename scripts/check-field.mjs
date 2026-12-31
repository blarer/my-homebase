// Holds the built WebAssembly module, not only its source, to the rules in field/RULES.md.
// These are samples. The proofs and the full tests are in field/ and run while it is built.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const file = await readFile(new URL("../src/field/field.wasm", import.meta.url));
const origin = JSON.parse(await readFile(new URL("../src/field/field.wasm.json", import.meta.url), "utf8"));
assert.equal(createHash("sha256").update(file).digest("hex"), origin.sha256, "the module is the recorded one");
const module = await WebAssembly.compile(file);
assert.deepEqual(WebAssembly.Module.imports(module), [], "it asks the page for nothing");
const size = gzipSync(file, { level: 9 }).length;
assert.ok(size <= 60 * 1024, `${size} bytes compressed`);

const MOST = 4000;
const SIZES = [24, 4096 * 8, 64 * 4, MOST * 28, MOST * 12];

async function open() {
  const wasm = (await WebAssembly.instantiate(module, {})).exports;
  wasm.__wasm_call_ctors();
  let at = wasm.blood_alloc(SIZES.reduce((a, b) => a + b), 16) >>> 0;
  assert.notEqual(at, 0);
  const [field, nodes, exits, motes, points] = SIZES.map((bytes) => (at += bytes) - bytes);
  const lent = [field, nodes, 4096, exits, 64, motes, MOST, points, MOST];
  return {
    memory: wasm.memory,
    points: new Float32Array(wasm.memory.buffer, points, MOST * 3),
    at: new Uint32Array(wasm.memory.buffer, motes, MOST * 7),
    start: (...more) => wasm.veins_start(...lent, ...more),
    step: (...more) => wasm.veins_step(...lent, ...more),
  };
}

const a = await open();
const b = await open();
const [w, h] = [1440, 900];
assert.equal(a.start(2, w, h, 1e9), MOST);
assert.equal(b.start(2, w, h, 1e9), MOST);
const bytes = a.memory.buffer.byteLength;
const old = new Float32Array(a.points.length);
const oldAt = new Uint32Array(a.at.length);

let steps = 0;
for (let n = 0; n < 1200; n++) {
  const us = n % 50 === 0 ? 60_000_000 : 16_667;
  const pointer = [700 + 500 * Math.sin(n / 40), 450 + 300 * Math.cos(n / 31), n % 400 < 250 ? 1 : 0];
  old.set(a.points);
  oldAt.set(a.at);
  a.step(us, ...pointer);
  b.step(us, ...pointer);
  steps++;
  const far = (600 * Math.min(us, 33_000)) / 1e6 + 0.001;
  for (let i = 0; i < MOST; i++) {
    const [x, y, glow] = [a.points[i * 3], a.points[i * 3 + 1], a.points[i * 3 + 2]];
    if (!(x >= -32 && x <= w + 32 && y >= -32 && y <= h + 32)) assert.fail(`rule 3 or 4: point ${i} at ${x}, ${y}`);
    if (!(glow >= 0 && glow <= 1)) assert.fail(`rule 4: brightness ${glow}`);
    const back = a.at[i * 7 + 1] < oldAt[i * 7 + 1];
    if (!back && Math.hypot(x - old[i * 3], y - old[i * 3 + 1]) > far) assert.fail(`rule 6: point ${i} is too fast`);
  }
}
assert.deepEqual(a.points, b.points, "rule 1: the same picture");
assert.equal(a.memory.buffer.byteLength, bytes, "rule 8: the memory has not grown");

for (const [width, height, wanted] of [[0, 0, 9], [w, h, 0], [NaN, -1, 9], [Infinity, 1, MOST]]) {
  a.start(1, width, height, wanted);
  for (const x of [NaN, Infinity, -1e30, 5]) a.step(33_000, x, x, 1);
  assert.ok(a.points.every(Number.isFinite), "rule 9");
}

a.start(2, w, h, MOST);
for (let i = 0; i < 500; i++) a.step(8333, 700, 450, 1);
const begin = performance.now();
for (let i = 0; i < 2000; i++) a.step(8333, 700, 450, 1);
const each = (performance.now() - begin) / 2000;
console.log(`field.wasm: ${file.length} bytes, ${size} compressed; ${steps} sampled steps; ${each.toFixed(3)} ms a step at ${MOST} points`);
