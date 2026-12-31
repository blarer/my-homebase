import { hydrate } from "@solidjs/web";
import { App, type Page } from "./App";

const root = document.getElementById("root")!;
hydrate(() => <App page={root.dataset.page as Page} />, root);
