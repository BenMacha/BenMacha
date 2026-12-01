#!/usr/bin/env node
// The LinkedIn cover as PNG files, from profile-contrib/cover.svg: 1584 x 396 (the size LinkedIn asks for)
// and twice that for sharp screens. Drawn by resvg with the Poppins files of the kit, so the text is the
// same as in the SVG.
//
// Usage: node scripts/cover_png.mjs <folder holding node_modules/@resvg/resvg-js> [cover.svg] [out folder]
// The workflow installs @resvg/resvg-js in a temporary folder: the repository keeps no dependency.

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const [modules, input = "profile-contrib/cover.svg", out = "profile-contrib"] = process.argv.slice(2);
if (!modules) {
  console.error("usage: node scripts/cover_png.mjs <folder with node_modules/@resvg/resvg-js> [cover.svg] [out folder]");
  process.exit(1);
}
const { Resvg } = createRequire(join(resolve(modules), "noop.js"))("@resvg/resvg-js");
const fonts = ["Bold", "SemiBold", "Medium", "Regular"].map((w) => join(HERE, "anatomy-book/fonts", `Poppins-${w}.ttf`));
const svg = readFileSync(input, "utf8");
for (const [scale, name] of [
  [1, "cover.png"],
  [2, "cover@2x.png"],
]) {
  const png = new Resvg(svg, {
    fitTo: { mode: "zoom", value: scale },
    font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Poppins" },
  })
    .render()
    .asPng();
  writeFileSync(join(out, name), png);
  console.log(`wrote ${join(out, name)} (${(png.length / 1024).toFixed(0)} KB)`);
}
