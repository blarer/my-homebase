import url from "./field.wasm?url";

/** What field/host.blood exports, plus the allocator that Blood adds. */
interface Exports {
  memory: WebAssembly.Memory;
  __wasm_call_ctors(): void;
  blood_alloc(bytes: number, align: number): number;
  veins_start(
    field: number,
    nodes: number, nodesLen: number,
    exits: number, exitsLen: number,
    motes: number, motesLen: number,
    points: number, pointsLen: number,
    seed: number, width: number, height: number, wanted: number,
  ): number;
  veins_step(
    field: number,
    nodes: number, nodesLen: number,
    exits: number, exitsLen: number,
    motes: number, motesLen: number,
    points: number, pointsLen: number,
    passedUs: number, x: number, y: number, touching: number,
  ): void;
}

export const MOST = 4000;
/** Numbers per point: x, y and brightness. */
export const PER_POINT = 3;

export interface FieldModule {
  /** The module's own memory, never a copy: x, y, brightness for each point. */
  readonly points: Float32Array<ArrayBuffer>;
  /** Lays out a new field, and returns its number of points. */
  start(seed: number, width: number, height: number, wanted: number): number;
  step(milliseconds: number, x: number, y: number, touching: boolean): void;
}

// Sizes of the records in field/veins.blood, all made of 4-byte numbers.
const FIELD = 24;
const NODE = 8;
const NODES = 64 * 64;
const EXITS = 64;
const MOTE = 28;

export async function loadField(): Promise<FieldModule> {
  const { instance } = await WebAssembly.instantiateStreaming(fetch(url), {});
  const wasm = instance.exports as unknown as Exports;
  wasm.__wasm_call_ctors();

  // The only memory it ever gets.
  const field = wasm.blood_alloc(FIELD + NODES * NODE + EXITS * 4 + MOST * (MOTE + PER_POINT * 4), 16) >>> 0;
  if (field === 0) throw new Error("no memory for the field");
  const nodes = field + FIELD;
  const exits = nodes + NODES * NODE;
  const motes = exits + EXITS * 4;
  const points = motes + MOST * MOTE;

  return {
    points: new Float32Array(wasm.memory.buffer as ArrayBuffer, points, MOST * PER_POINT),
    start: (seed, width, height, wanted) =>
      wasm.veins_start(field, nodes, NODES, exits, EXITS, motes, MOST, points, MOST, seed, width, height, wanted),
    step: (ms, x, y, touching) =>
      wasm.veins_step(
        field, nodes, NODES, exits, EXITS, motes, MOST, points, MOST,
        Math.min(ms * 1000, 0xffffffff), x, y, touching ? 1 : 0,
      ),
  };
}
