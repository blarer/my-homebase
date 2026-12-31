# louds.net

A page with a name on it.

It is prerendered with [Solid 2.0](https://docs.solidjs.com) and Vite, and served as static files by
a Cloudflare Worker. The field behind the words is a WebAssembly module written in Blood; the page
gives it time, a size and the pointer, and draws the points it returns with WebGL2.

```sh
npm ci
npm run field     # field/ -> src/field/field.wasm, needs Nix
npm run dev       # http://127.0.0.1:5173
npm run check     # types
npm test          # the built module against its rules
npm run build     # dist/
npm run preview   # dist/ as Cloudflare serves it, with redirects and headers
```

| Path | |
|---|---|
| `src/App.tsx`, `src/style.css` | the page and the 404 page |
| `src/field/` | loads the module and draws it |
| `field/` | the module: `veins.blood`, its rules in `RULES.md`, and its tests |
| `scripts/prerender.mjs` | writes the finished HTML |
| `public/` | redirects, headers, share image |

`blood-gate`, run in `field/`, decides whether the module is correct. Its rules change only with the
owner's approval.

The page works without the field: with no JavaScript, WebGL2 or WebAssembly the words are all there
is, and with reduced motion the field is a still picture.

The typeface is [Commit Mono](https://commitmono.com), under the SIL Open Font License in
`src/assets/`.
