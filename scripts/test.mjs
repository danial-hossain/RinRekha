import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { unlink } from "node:fs/promises";

// DOM component tests, not a replacement for browser layout/screen-reader QA.
const dom = new JSDOM(
  '<!doctype html><html><body><div id="test-root"></div></body></html>',
  { url: "http://localhost/" },
);
for (const key of [
  "window",
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLDialogElement",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
  "Node",
])
  globalThis[key] = dom.window[key];
Object.defineProperty(globalThis, "navigator", {
  value: dom.window.navigator,
  configurable: true,
});
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.scrollTo = () => {};
HTMLElement.prototype.scrollIntoView = function () {};
// Native dialog support is provided by browsers; model its open state in jsdom.
HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
const outfile = new URL("../.qa-tests.mjs", import.meta.url);
await build({
  entryPoints: ["tests/frontend.test.jsx"],
  outfile: outfile.pathname.replace(/^\/(\w:)/, "$1"),
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  jsx: "automatic",
  loader: { ".css": "empty" },
  logLevel: "error",
});
try {
  await import(outfile.href + "?run=" + Date.now());
} finally {
  await unlink(outfile);
}
