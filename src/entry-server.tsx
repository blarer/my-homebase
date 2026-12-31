import { generateHydrationScript, renderToString } from "@solidjs/web";
import { App, type Page } from "./App";

export const render = (page: Page) => renderToString(() => <App page={page} />, { noScripts: true });

/** The inline script that `hydrate` expects on the page. */
export const bootstrap = /<script>.*<\/script>/s.exec(generateHydrationScript({ eventNames: [] }))![0];
