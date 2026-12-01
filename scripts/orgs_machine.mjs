#!/usr/bin/env node
// Draws the organizations and projects as a page of the technical book: a round island with a
// fountain, a ring road and avenues, its lots around the plaza. Pepprio is a restaurant, Pignelle a real-estate agency, the
// personal workshop a shed with a workbench, nervure a studio with a chart in its window, the open
// source work an apartment building with one window per pull request, and the stack a garden with
// one bed per section. The ledger under the island numbers the lots.
//
// Usage: node scripts/orgs_machine.mjs [out.svg]   (default profile-contrib/orgs.svg)
// Data: profile-contrib/profile.json (organizations, stack), stats.json (pull requests) and
// packages.json (npm downloads), all written or kept by scripts/contributions.py.
// Node 20+, built-ins only. The figure kit is in scripts/anatomy-book/.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { orgRow, TONE } from "./anatomy-book/org-row.mjs";
import { toneOf } from "./anatomy-book/stack-rack.mjs";
import { compact, esc, page, pin, place, textWidth } from "./anatomy-book/theme.mjs";
import { logoMark } from "./logos.mjs";

const output = process.argv[2] || "profile-contrib/orgs.svg";
const read = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};
const profile = read(process.env.PROFILE_JSON || "profile-contrib/profile.json", {});
const stats = read(process.env.STATS_JSON || "profile-contrib/stats.json", {});
const packages = read(process.env.PACKAGES_JSON || "profile-contrib/packages.json", {});
const count = (v) => Math.max(0, Math.floor(Number(v) || 0));
const fmt = (n) => n.toLocaleString("en-US");

// The lots come from profile.json ("organizations"): name, what, building, plate (default the
// name), links. The studio reads its npm downloads from packages.json ("package") and its chart
// count from "chart_types" (or the package description); the apartment building its windows from
// stats.json; the garden its beds from the stack.
const KIND = { restaurant: "restaurant", agency: "agency", workshop: "workshop", studio: "studio", apartments: "apartment building", garden: "garden" };
const pkgs = Array.isArray(packages.packages) ? packages.packages : [];
const projects = (Array.isArray(stats.projects) ? stats.projects : [])
  .map((p) => ({ name: String(p.name ?? ""), logo: String(p.logo || "repo"), prs: (Array.isArray(p.prs) ? p.prs : []).filter((x) => ["merged", "open", "closed"].includes(x.state)).sort((a, b) => count(a.number) - count(b.number)).map((x) => x.state) }))
  .filter((p) => p.prs.length);
const states = projects.flatMap((p) => p.prs);
const PRS = { merged: states.filter((s) => s === "merged").length, open: states.filter((s) => s === "open").length, closed: states.filter((s) => s === "closed").length };
const groups = (profile.stack?.shelves || []).flat().map((g, i) => ({ label: g.label, tone: g.tone ?? toneOf(g.label, i), items: g.items || [] }));
const techs = groups.reduce((n, g) => n + g.items.length, 0);
const LIT = profile.stack?.lit || "";

const LOTS = (profile.organizations || []).map((o) => {
  const lot = { ...o, kind: o.building || "workshop", plate: o.plate || o.name, links: (o.links || []).map((l) => l.label), tone: TONE[o.building] || "sap" };
  if (lot.kind === "studio") {
    const pkg = pkgs.find((p) => p.name === (o.package || o.name)) || {};
    lot.downloads = count(pkg.downloads);
    lot.charts = count(o.chart_types) || count(/(\d+)\s+chart types/.exec(pkg.description || "")?.[1]);
    lot.facts = [lot.charts ? `${lot.charts} chart types` : "", `${fmt(lot.downloads)} npm downloads`].filter(Boolean).join(" · ");
  }
  if (lot.kind === "apartments") {
    lot.projects = projects;
    lot.facts = `one window per pull request, ${projects.length} projects`;
  }
  if (lot.kind === "garden") {
    lot.groups = groups;
    lot.lit = LIT;
    lot.facts = LIT ? `the tree: ${LIT}, used every day` : "";
  }
  return lot;
});

const W = 840;
const AW = W - 44;
const describe = (o) => {
  if (o.kind === "apartments") return `${o.name}, an apartment building with one window per pull request: ${PRS.merged} merged (lit green), ${PRS.open} under review (red), ${PRS.closed} closed without merge (dark), one floor per project (${projects.map((p) => p.name).join(", ")})`;
  if (o.kind === "garden") return `${o.name}, ${techs} plants in ${groups.length} raised beds, one per section of the stack (${groups.map((g) => g.label).join(", ")}), a tree for ${LIT}`;
  if (o.kind === "studio") return `${o.name}, a studio under a sawtooth roof with a chart in its window (${o.what.toLowerCase()}, ${o.facts}, ${o.links.join(", ")})`;
  const look = { restaurant: "a restaurant with a striped awning and a service counter", agency: "an agency under a gable roof with a for-sale board", workshop: "a workshop with a workbench, a screen and a lamp" }[o.kind] || "a building";
  return `${o.name}, ${look} (${o.what.toLowerCase()}, ${o.links.join(", ")})`;
};
const label = `A round isometric island with a fountain on a plaza, a ring road around it and avenues between ${LOTS.length} lots: ${LOTS.map(describe).join("; ")}.`;

const scene = orgRow({ lots: LOTS, logoMark, width: AW });
const AY = 56;
const art = place(scene.svg, 22, AY, AW);
const s = AW / scene.width;
const pt = ([x, y]) => [22 + x * s, AY + y * s];
// a map pin on each roof
const C = scene.points.map((p, i) => pin(i + 1, pt(p), LOTS[i].tone, 7.5, 20));

// ---------------------------------------------------------------- ledger: three columns under the island
const L = [];
const COLS = 3;
const CW = (W - 48) / COLS;
const top = AY + art.h + 18;
const ROW = 90;
const cut = (text, room, size, face) => {
  let t = String(text);
  if (textWidth(t, size, face) <= room) return t;
  while (t.length > 1 && textWidth(t + "…", size, face) > room) t = t.slice(0, -1);
  return t.trimEnd() + "…";
};
LOTS.forEach((o, i) => {
  const x = 24 + (i % COLS) * CW;
  const y = top + Math.floor(i / COLS) * ROW;
  const room = CW - 40;
  L.push(pin(i + 1, [x + 7.5, y + 9], o.tone));
  L.push(`<text x="${x + 22}" y="${y + 14}"><tspan class="h ${o.tone === "leaf" ? "ink" : o.tone}" font-size="16">${esc(o.name)}</tspan><tspan class="mono muted" font-size="9.5" dx="7">${esc(KIND[o.kind] || o.kind)}</tspan></text>`);
  if (o.kind === "apartments") {
    L.push(`<text class="tx" x="${x + 22}" y="${y + 31}" font-size="11.5"><tspan class="sap">${PRS.merged} merged</tspan><tspan class="muted"> · </tspan><tspan class="pol">${PRS.open} in review</tspan><tspan class="muted"> · </tspan><tspan class="muted">${PRS.closed} closed</tspan></text>`);
  } else if (o.kind === "garden") {
    L.push(`<text class="tx ink2" x="${x + 22}" y="${y + 31}" font-size="11.5">${esc(cut(`${techs} technologies in ${groups.length} beds`, room, 11.5))}</text>`);
  } else L.push(`<text class="tx ink2" x="${x + 22}" y="${y + 31}" font-size="11.5">${esc(cut(o.what, room, 11.5))}</text>`);
  // the links on one line when they fit, else one per line
  const joined = o.links.join(" · ");
  const lines = [o.facts, ...(textWidth(joined, 9.4, "mono") <= room ? [joined] : o.links)].filter(Boolean);
  lines.forEach((t, j) => L.push(`<text class="mono muted" x="${x + 22}" y="${y + 47 + j * 14}" font-size="9.4">${esc(cut(t, room, 9.4, "mono"))}</text>`));
  if (i % COLS) L.push(`<path class="rule" d="M${x - 10} ${y}V${y + ROW - 16}"/>`);
});
const H = Math.round(top + Math.ceil(LOTS.length / COLS) * ROW + 36);

const svg = page({
  width: W,
  height: H,
  fig: 1,
  chapter: "01",
  title: "Organizations & projects",
  caption: `${LOTS.length} lots around one round plaza, one per organization or project, a ring road and avenues between them.`,
  heading: "Organizations and projects",
  label,
  body: art.svg + C.join("") + L.join(""),
});

const out = compact(svg);
mkdirSync(dirname(output) || ".", { recursive: true });
writeFileSync(output, out);
console.log(`wrote ${output} (${(Buffer.byteLength(out) / 1024).toFixed(1)} KB)`);
