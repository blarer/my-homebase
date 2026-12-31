import { Show } from "solid-js";
import { Field } from "./Field";

export type Page = "home" | "lost";

export function App(props: { page: Page }) {
  let words!: HTMLDivElement;
  return (
    <>
      <Field words={() => words} />
      <main>
        <div class="words" ref={words}>
          <Show
            when={props.page === "home"}
            fallback={
              <>
                <h1>nothing here.</h1>
                <nav>
                  <a href="/">back</a>
                </nav>
              </>
            }
          >
            <h1>blare</h1>
            <p>i make software.</p>
            <nav>
              <a href="https://github.com/blarer">github</a>
              <a href="mailto:blare@louds.net">blare@louds.net</a>
            </nav>
          </Show>
        </div>
      </main>
    </>
  );
}
