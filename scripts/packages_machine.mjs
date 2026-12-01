#!/usr/bin/env node
// Draws the Packagist and npm packages as a page of the technical book: one slatted crate per package on a
// shelf, holding parcels in proportion to its installs, with a counter under it giving the
// registry total. Label plates take the registry colour (Packagist amber, npm berry); a package
// not downloaded yet stands sealed. The ledger on the left numbers the crates.
//
// Usage: node scripts/packages_machine.mjs [downloads.json] [out.svg]
//   downloads.json: {"packages": [{"name": "benmacha/diagram-bundle", "downloads": 64, "what": "..."}]} written by scripts/contributions.py
// Node 20+, built-ins only. The figure kit is in scripts/anatomy-book/.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { crateShelf } from "./anatomy-book/crate-shelf.mjs";
import { compact, esc, keyLine, page, pin, place } from "./anatomy-book/theme.mjs";

const input = process.argv[2] || "profile-contrib/packages.json";
const output = process.argv[3] || "profile-contrib/packages.svg";
let data = {};
try {
  data = JSON.parse(readFileSync(input, "utf8"));
} catch {
  data = {};
}
// {"packages": [{name, downloads, what, description}]} from scripts/contributions.py; an older {"vendor/name": downloads} still works
const list = Array.isArray(data.packages) ? data.packages : Object.entries(data).filter(([, v]) => Number.isFinite(v)).map(([name, downloads]) => ({ name, downloads }));
// registry: "npm", or Packagist by default; each has its colour (Packagist amber, npm berry)
const PACKAGES = list.map((p) => {
  const npm = String(p.registry || "").toLowerCase() === "npm";
  return { name: String(p.name), what: String(p.what || p.description || "").slice(0, 34), downloads: Math.max(0, Math.floor(Number(p.downloads) || 0)), registry: npm ? "npm" : "Packagist", tone: npm ? "ber" : "pol" };
});
const short = (name) => name.split("/").pop();
const downloads = (name) => PACKAGES.find((p) => p.name === name)?.downloads ?? 0;
const TOTAL = PACKAGES.reduce((sum, p) => sum + p.downloads, 0);
const fmt = (n) => n.toLocaleString("en-US");

const W = 840;
const SIDE = 250;
const label = `An isometric shelf holding ${PACKAGES.length} slatted crates, one per package on Packagist or npm, each with parcels in proportion to its downloads and a counter on the shelf edge: ${PACKAGES.map((p) => `${p.name} ${fmt(downloads(p.name))} downloads`).join(", ")}.`;
const AX = SIDE + 20;
const AW = W - AX - 22;
const scene = crateShelf({ packages: PACKAGES.map((p) => ({ name: p.name, downloads: downloads(p.name), tone: p.tone })), width: AW });
const AY = 92;
const art = place(scene.svg, AX, AY, AW);
const s = AW / scene.width;
// a numbered pin on each crate; the key names the parts and the registry colours
const C = scene.points.map(([x, y], i) => pin(i + 1, [AX + x * s, AY + y * s], PACKAGES[i].tone, 7.5, 26));
const registries = [...new Map(PACKAGES.map((p) => [p.registry, p.tone])).entries()].sort();
C.push(keyLine([{ n: "#", label: "crate, label, counter", tone: "leaf" }, ...registries.map(([label, tone]) => ({ swatch: true, label, tone })), { swatch: true, label: "parcels: downloads", tone: "sap" }], AX + 10, 70, { gap: 18 }).svg);
const H = Math.round(Math.max(AY + art.h, 74 + PACKAGES.length * 56) + 52);

const L = [];
const top = 80;
const ROW = 56;
PACKAGES.forEach((p, i) => {
  const y = top + i * ROW;
  const n = downloads(p.name);
  L.push(pin(i + 1, [31.5, y - 4.5], p.tone));
  L.push(`<text class="h ink" x="46" y="${y}" font-size="13.5">${esc(short(p.name))}</text>`);
  L.push(`<text class="tx ink2" x="46" y="${y + 17}" font-size="11.5">${esc(p.what)}</text>`);
  L.push(`<text class="h ${n ? "sap" : "muted"}" x="${SIDE}" y="${y}" font-size="15" text-anchor="end">${fmt(n)}</text>`);
  L.push(`<text class="mono ${p.tone}" x="${SIDE}" y="${y + 17}" font-size="9.5" text-anchor="end">${p.registry === "npm" ? "npm" : "packagist"}</text>`);
  if (i < PACKAGES.length - 1) L.push(`<path class="rule" d="M46 ${y + 32}H${SIDE}"/>`);
});
L.push(`<path class="rule" d="M${SIDE + 10} 56V${H - 54}"/>`);

const svg = page({
  width: W,
  height: H,
  fig: 3,
  chapter: "03",
  title: "Packages on Packagist and npm",
  caption: `Package shelf: ${PACKAGES.length} packages, ${fmt(TOTAL)} downloads in all.`,
  note: "downloads from Packagist and npm",
  heading: "Packages on Packagist and npm",
  label,
  body: L.join("") + art.svg + C.join(""),
});

const out = compact(svg);
mkdirSync(dirname(output) || ".", { recursive: true });
writeFileSync(output, out);
console.log(`wrote ${output} (${(Buffer.byteLength(out) / 1024).toFixed(1)} KB)`);
