import { createSignal, onSettled } from "solid-js";

/** The canvas behind the page. It stays empty when the field cannot run. */
export function Field(props: { words: () => HTMLElement }) {
  let canvas!: HTMLCanvasElement;
  const [shown, setShown] = createSignal(false);

  onSettled(() => {
    const page = new AbortController();
    // The words come first. The field starts to load while they settle.
    const wait = setTimeout(async () => {
      const { run } = await import("./field/run");
      if (!page.signal.aborted) await run(canvas, props.words(), setShown, page.signal);
    }, 500);
    return () => {
      clearTimeout(wait);
      page.abort();
    };
  });

  return <canvas ref={canvas} class={{ shown: shown() }} aria-hidden="true" />;
}
