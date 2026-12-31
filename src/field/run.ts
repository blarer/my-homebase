import { createPainter } from "./draw";
import { loadField, MOST } from "./module";

const SEED = 2;
/** One point for this many square pixels, so a phone gets fewer. */
const AREA_PER_POINT = 300;
const FEWEST = 1400;
/** A frame that takes longer than this is slow, in milliseconds. */
const SLOW = 24;
/** The last points to be drawn fade out over this many, as in the shader. */
const FADING = 200;

/**
 * Runs the field on `canvas` until `signal` aborts. The page is already complete without it, so
 * where WebGL2 or WebAssembly is missing this does nothing.
 */
export async function run(
  canvas: HTMLCanvasElement,
  words: HTMLElement,
  setShown: (shown: boolean) => void,
  signal: AbortSignal,
): Promise<void> {
  if (typeof WebAssembly === "undefined") return;
  let painter = await createPainter(canvas);
  if (!painter) return;
  const field = await loadField();
  if (signal.aborted) return;

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const day = matchMedia("(prefers-color-scheme: light)");
  const small = navigator.hardwareConcurrency <= 4;

  let width = 0;
  let height = 0;
  let count = 0;
  /** How many points are visible, moving towards `aim`. The last few of them are fading. */
  let drawn = 0;
  let aim = 0;
  let light = day.matches ? 1 : 0;
  let x = 0;
  let y = 0;
  let touching = false;
  let frame = 0;
  let last = 0;
  let pace = 0;
  let calm = 0;

  const paint = () => painter?.paint(field.points, count, drawn, light);

  const tick = (now: number) => {
    const passed = Math.max(now - last, 0);
    last = now;
    field.step(passed, x, y, touching);
    const share = Math.min(passed / 1000, 0.1);
    light += ((day.matches ? 1 : 0) - light) * Math.min(share * 7, 1);
    drawn += (aim - drawn) * Math.min(share * 2.5, 1);
    paint();

    // A device that cannot keep up draws fewer points; the field itself keeps them all.
    pace += (Math.min(passed, 100) - pace) * 0.05;
    if (pace > SLOW && now > calm && aim > FEWEST) {
      aim = Math.max(FEWEST, aim * 0.75);
      calm = now + 2000;
    }
    frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  /** Moves when it may, and otherwise leaves one finished picture. */
  const go = () => {
    stop();
    if (!painter || document.hidden) return;
    if (still.matches) {
      drawn = aim;
      light = day.matches ? 1 : 0;
      paint();
      return;
    }
    last = performance.now();
    pace = 0;
    calm = last + 2000;
    frame = requestAnimationFrame(tick);
  };

  const fit = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    painter?.resize(width, height, Math.min(devicePixelRatio, 2));
    painter?.quiet(words.getBoundingClientRect());
  };

  const begin = () => {
    const wanted = Math.min(MOST, Math.max(FEWEST, Math.round((width * height) / AREA_PER_POINT)));
    count = field.start(SEED, width, height, small ? Math.ceil(wanted / 2) : wanted);
    aim = count + FADING;
    drawn = still.matches ? aim : 0;
    setShown(true);
    go();
  };

  let settled = 0;
  const resized = () => {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    fit();
    if (!frame) paint();
    // The veins fit one size of page. Once the size rests, fade over to new ones.
    setShown(false);
    clearTimeout(settled);
    settled = window.setTimeout(begin, 450);
  };

  const point = (event: PointerEvent) => {
    x = event.clientX;
    y = event.clientY;
    touching = true;
  };
  const release = (event: PointerEvent) => {
    if (event.type !== "pointerup" || event.pointerType !== "mouse") touching = false;
  };

  const on = { signal, passive: true };
  addEventListener("pointermove", point, on);
  addEventListener("pointerdown", point, on);
  addEventListener("pointerup", release, on);
  addEventListener("pointercancel", release, on);
  document.documentElement.addEventListener("pointerleave", release, on);
  addEventListener("scroll", () => painter?.quiet(words.getBoundingClientRect()), on);
  document.addEventListener("visibilitychange", go, on);
  still.addEventListener("change", go, on);
  day.addEventListener("change", () => still.matches && go(), on);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    stop();
    painter = undefined;
    setShown(false);
  }, { signal });
  canvas.addEventListener("webglcontextrestored", async () => {
    painter = await createPainter(canvas);
    if (!painter || signal.aborted) return;
    fit();
    setShown(true);
    go();
  }, { signal });

  const size = new ResizeObserver(resized);
  fit();
  begin();
  size.observe(canvas);
  signal.addEventListener("abort", () => {
    stop();
    clearTimeout(settled);
    size.disconnect();
  });
}
