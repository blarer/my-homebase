// Writes the finished pages: the app rendered to HTML, with its styles and font inside.
import { createHash } from "node:crypto";
import { readFile, rm, writeFile } from "node:fs/promises";
import { bootstrap, render } from "../build/server/entry-server.js";

const dist = new URL("../dist/", import.meta.url);
const shell = await readFile(new URL("index.html", dist), "utf8");

const link = shell.match(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/);
if (!link) throw new Error("the build has no stylesheet to put into the page");
const sheet = new URL(link[1], dist);
const css = await readFile(sheet, "utf8");
await rm(sheet);

const share = `<link rel="canonical" href="https://louds.net/" />
    <meta property="og:title" content="blare" />
    <meta property="og:description" content="i make software." />
    <meta property="og:url" content="https://louds.net/" />
    <meta property="og:type" content="website" />
    <meta property="og:image" content="https://louds.net/share.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />`;

const pages = [
  { file: "index.html", page: "home", title: "blare", meta: share },
  { file: "404.html", page: "lost", title: "nothing here", meta: '<meta name="robots" content="noindex" />' },
];

for (const { file, page, title, meta } of pages) {
  const parts = {
    [link[0]]: `<style>${css}</style>`,
    "<!--bootstrap-->": bootstrap,
    "<!--title-->": title,
    "<!--meta-->": meta,
    'data-page="home"': `data-page="${page}"`,
    "<!--app-->": render(page),
  };
  let html = shell;
  for (const [mark, text] of Object.entries(parts)) {
    if (!html.includes(mark)) throw new Error(`the page template has no ${mark}`);
    html = html.replace(mark, () => text);
  }
  await writeFile(new URL(file, dist), html);
}

// The security policy allows that one inline script by its hash.
const headers = new URL("_headers", dist);
const code = bootstrap.slice("<script>".length, -"</script>".length);
const hash = `'sha256-${createHash("sha256").update(code).digest("base64")}'`;
await writeFile(headers, (await readFile(headers, "utf8")).replace("{bootstrap}", hash));
