#!/usr/bin/env node
// Draws the LinkedIn cover (1584 x 396): the current role, the projects (Pepprio, nervure), the open
// source contributions with their counts, the stack and the contact. The left quarter stays empty:
// LinkedIn puts the profile photo there. The numbers come from the same JSON as the other figures, so
// the workflow keeps them up to date; the PNG to upload is made from this SVG (any browser or resvg).
//
// Usage: node scripts/cover_machine.mjs [stats.json] [profile.json] [out.svg]
// Node 20+, built-ins only. Poppins (OFL) is embedded, cut down to the characters the cover prints.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { subsetWoff } from "./anatomy-book/font-subset.mjs";
import { LOGOS, gridPath } from "./logos.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const [statsFile = "profile-contrib/stats.json", profileFile = "profile-contrib/profile.json", output = "profile-contrib/cover.svg"] = process.argv.slice(2);
const read = (file, fallback) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
};
const stats = read(statsFile, { projects: [] });
const profile = read(profileFile, {});

// Merged pull requests by upstream project
const merged = (prefixes) =>
  (stats.projects || []).filter((p) => prefixes.some((x) => String(p.repo).toLowerCase().startsWith(x))).reduce((n, p) => n + (Number(p.merged) || 0), 0);
const upstream = [
  { key: "symfony", name: "Symfony", n: merged(["symfony/"]) },
  { key: "apiplatform", name: "API Platform", n: merged(["api-platform/"]) },
  { key: "caddy", name: "Caddy", n: merged(["caddyserver/"]) },
];
const total = Number(stats.merged) || upstream.reduce((n, u) => n + u.n, 0);
const lots = profile.organizations || [];
const charts = Number(lots.find((o) => /nervure/i.test(o.name || ""))?.chart_types ?? profile.chart_types ?? 89) || 89;

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const W = 1584;
const H = 396;

// ---------------------------------------------------------------- fonts
const FACES = { 700: "Poppins-Bold", 600: "Poppins-SemiBold", 500: "Poppins-Medium", 400: "Poppins-Regular" };
const used = { 700: "", 600: "", 500: "", 400: "" };
const parts = [];
const text = (x, y, value, { size = 16, weight = 400, fill = "#111827", anchor = "start", spacing = 0 } = {}) => {
  used[weight] += value;
  const ls = spacing ? ` letter-spacing="${spacing}"` : "";
  parts.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${ls}>${esc(value)}</text>`);
};
// width of a text, measured from the font's advance widths (hmtx), to place what follows it
const metrics = {};
function advance(weight) {
  if (metrics[weight]) return metrics[weight];
  const buf = readFileSync(join(HERE, "anatomy-book/fonts", `${FACES[weight]}.ttf`));
  const tables = {};
  for (let i = 0, n = buf.readUInt16BE(4); i < n; i++) {
    const o = 12 + i * 16;
    tables[buf.toString("ascii", o, o + 4)] = buf.readUInt32BE(o + 8);
  }
  const unitsPerEm = buf.readUInt16BE(tables.head + 18);
  const hmetrics = buf.readUInt16BE(tables.hhea + 34);
  const cmap = tables.cmap;
  let sub = 0;
  for (let i = 0, n = buf.readUInt16BE(cmap + 2); i < n; i++) {
    const r = cmap + 4 + i * 8;
    if (buf.readUInt16BE(r) === 3 && buf.readUInt16BE(r + 2) === 1) sub = cmap + buf.readUInt32BE(r + 4);
  }
  const segs = buf.readUInt16BE(sub + 6) / 2;
  const glyph = (code) => {
    for (let s = 0; s < segs; s++) {
      const end = buf.readUInt16BE(sub + 14 + s * 2);
      if (code > end) continue;
      const start = buf.readUInt16BE(sub + 16 + segs * 2 + s * 2);
      if (code < start) return 0;
      const delta = buf.readInt16BE(sub + 16 + segs * 4 + s * 2);
      const rangeAt = sub + 16 + segs * 6 + s * 2;
      const range = buf.readUInt16BE(rangeAt);
      if (!range) return (code + delta) & 0xffff;
      const g = buf.readUInt16BE(rangeAt + range + (code - start) * 2);
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
  const width = (g) => buf.readUInt16BE(tables.hmtx + Math.min(g, hmetrics - 1) * 4);
  return (metrics[weight] = { unitsPerEm, glyph, width });
}
const measure = (value, size, weight, spacing = 0) => {
  const m = advance(weight);
  let w = 0;
  for (const ch of value) w += m.width(m.glyph(ch.codePointAt(0))) + 0;
  return (w / m.unitsPerEm) * size + spacing * [...value].length;
};

// ---------------------------------------------------------------- brand marks
// another SVG file placed in a box, its ids and classes renamed so they cannot meet ours
let marks = 0;
function mark(file, x, y, w, h) {
  const src = readFileSync(join(HERE, "cover", file), "utf8");
  const viewBox = /viewBox="([^"]+)"/.exec(src)[1];
  const tag = `m${marks++}`;
  const inner = src
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/\b(id|class)="([^"]+)"/g, (_, a, v) => `${a}="${v.split(/\s+/).map((c) => `${tag}-${c}`).join(" ")}"`)
    .replace(/\.([A-Za-z][\w-]*)\s*\{/g, (_, c) => `.${tag}-${c} {`)
    .replace(/url\(#([^)]+)\)/g, (_, i) => `url(#${tag}-${i})`)
    .replace(/<title>[\s\S]*?<\/title>/g, "");
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}">${inner}</svg>`;
}
const logo = (key, x, y, size, color) =>
  `<path fill="${color}" fill-rule="evenodd" transform="translate(${x} ${y}) scale(${Math.round((size / 24) * 1000) / 1000})" d="${gridPath(LOGOS[key].d)}"/>`;

// ---------------------------------------------------------------- left column: role and projects
const A = 404;
const dot = (x, y, color) => parts.push(`<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`);
const RED = "#e2232a";
const GREEN = "#7bc313";
const SAP = "#17766b";

dot(A + 5, 41, RED);
text(A + 20, 46, "ACTUELLEMENT", { size: 13, weight: 600, fill: "#4b5563", spacing: 2.2 });
text(A, 90, "Chef de projet SI & IA générative", { size: 29, weight: 700 });
text(A, 130, "chez", { size: 18, weight: 500, fill: "#374151" });
parts.push(mark("orpi.svg", A + 50, 107, 56, 29));
parts.push(`<path d="M${A + 122} 111V135" stroke="#d1d5db" stroke-width="1.5"/>`);
text(A + 136, 130, "OrpiHub · plateforme data, agents IA & MCP", { size: 16.5, weight: 400, fill: "#374151" });
parts.push(`<path d="M${A} 154H${A + 540}" stroke="#e5e7eb" stroke-width="1.5"/>`);

function project(y, file, name, tag, tagColor, line, link) {
  parts.push(mark(file, A - 4, y - 2, 52, 52));
  text(A + 62, y + 24, name, { size: 27, weight: 700 });
  text(A + 62 + measure(name, 27, 700) + 14, y + 22, tag, { size: 11.5, weight: 600, fill: tagColor, spacing: 1.6 });
  text(A + 62, y + 47, line, { size: 15, weight: 400, fill: "#374151" });
  text(A + 62, y + 71, link, { size: 15.5, weight: 600, fill: "#111827" });
  // the arrow is drawn: Poppins has no "→", and a fallback font would differ from one renderer to another
  const ax = A + 62 + measure(link, 15.5, 600) + 7;
  parts.push(`<path d="M${ax} ${y + 66}h11m-4.5-4.5 4.5 4.5-4.5 4.5" fill="none" stroke="#111827" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`);
}
project(170, "pepprio.svg", "Pepprio", "MON PROJET", RED, "Toutes vos commandes de livraison. Une seule tablette.", "pepprio.com");
project(262, "nervure.svg", "nervure", "OPEN SOURCE", SAP, `Graphiques SVG animés, sans dépendance · ${charts} types · npm`, "nervure.benmacha.tn");

// ---------------------------------------------------------------- right column: stack, contributions, contact
const B = 1012;
dot(B + 5, 41, GREEN);
text(B + 20, 46, "FULL-STACK · SYMFONY · REACT", { size: 13, weight: 600, fill: "#4b5563", spacing: 2.2 });
const STACK = [
  ["php", "#777BB4"], ["symfony", "#000000"], ["react", "#149ECA"], ["typescript", "#3178C6"],
  ["graphql", "#E10098"], ["nodedotjs", "#5FA04E"], ["vuedotjs", "#42B883"], ["flutter", "#02569B"],
  ["mysql", "#4479A1"], ["postgresql", "#4169E1"], ["python", "#3776AB"], ["docker", "#2496ED"],
  ["jenkins", "#D24939"], ["git", "#F05032"], ["linux", "#111827"], ["sentry", "#362D59"],
];
const T = 50;
const GAP = 13;
STACK.forEach(([key, color], i) => {
  const x = B + (i % 8) * (T + GAP);
  const y = 62 + Math.floor(i / 8) * (T + 12);
  parts.push(`<rect x="${x}" y="${y}" width="${T}" height="${T}" rx="13" fill="#fff" stroke="#eceff3" filter="url(#lift)"/>`);
  parts.push(logo(key, x + 12, y + 12, 26, color));
});

dot(B + 5, 207, SAP);
text(B + 20, 212, `CONTRIBUTEUR OPEN SOURCE · ${total} PR FUSIONNÉES`, { size: 13, weight: 600, fill: "#4b5563", spacing: 2.2 });
let cx = B;
const LOGO_COLOR = { symfony: "#000000", apiplatform: "#38A9B4", caddy: "#1F88C0" };
for (const u of upstream) {
  const label = u.name;
  const count = String(u.n);
  const w = 16 + 22 + 8 + measure(label, 15, 600) + 8 + measure(count, 15, 700) + 16;
  parts.push(`<rect x="${cx}" y="226" width="${Math.round(w)}" height="40" rx="12" fill="#fff" stroke="#eceff3" filter="url(#lift)"/>`);
  parts.push(logo(u.key, cx + 16, 235, 22, LOGO_COLOR[u.key]));
  text(cx + 46, 252, label, { size: 15, weight: 600, fill: "#111827" });
  text(cx + 46 + measure(label, 15, 600) + 8, 252, count, { size: 15, weight: 700, fill: SAP });
  cx += Math.round(w) + 10;
}

// contact pills
const pill = (x, label, dark, dotColor) => {
  const w = Math.round(46 + measure(label, 17, 700) + 20);
  parts.push(`<rect x="${x}" y="292" width="${w}" height="48" rx="12" fill="${dark ? "#111111" : "#ffffff"}" stroke="${dark ? "#111111" : "#eceff3"}" filter="url(#lift)"/>`);
  parts.push(`<circle cx="${x + 24}" cy="316" r="5" fill="${dotColor}"/>`);
  text(x + 40, 322, label, { size: 17, weight: 700, fill: dark ? "#ffffff" : "#111827" });
  return w;
};
const first = pill(B, "contact@benmacha.tn", true, "#ff5a36");
pill(B + first + 12, "benmacha.tn", false, GREEN);

// ---------------------------------------------------------------- page
const faces = Object.entries(used)
  .filter(([, chars]) => chars)
  .map(([weight, chars]) => {
    const woff = subsetWoff(readFileSync(join(HERE, "anatomy-book/fonts", `${FACES[weight]}.ttf`)), chars, { kern: false });
    return `@font-face{font-family:P;font-weight:${weight};src:url(data:font/woff;base64,${woff.toString("base64")}) format("woff")}`;
  })
  .join("");
const label = `Ali Ben Macha. Currently IT and generative AI project manager at Orpi (OrpiHub: data platform, AI agents and MCP). Projects: Pepprio, every delivery order on one tablet; nervure, open source animated SVG charts, ${charts} chart types. Open source contributor, ${total} pull requests merged: ${upstream.map((u) => `${u.name} ${u.n}`).join(", ")}. Full-stack: Symfony, React. contact@benmacha.tn, benmacha.tn.`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<style>${faces}text{font-family:P,Poppins,"Segoe UI",system-ui,sans-serif}</style>
<defs>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.2" fill="#d6dbe1"/></pattern>
<radialGradient id="warm" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fbd5d3" stop-opacity=".9"/><stop offset="1" stop-color="#fbd5d3" stop-opacity="0"/></radialGradient>
<radialGradient id="fresh" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#e3f4d4" stop-opacity=".9"/><stop offset="1" stop-color="#e3f4d4" stop-opacity="0"/></radialGradient>
<linearGradient id="band" x1="0" x2="1"><stop offset="0" stop-color="#ec3b33"/><stop offset=".35" stop-color="#f28c28"/><stop offset=".6" stop-color="#f5c518"/><stop offset="1" stop-color="#3fae49"/></linearGradient>
<filter id="lift" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#0f172a" flood-opacity=".08"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="#fff"/>
<rect width="${W}" height="${H}" fill="url(#dots)"/>
<ellipse cx="1330" cy="40" rx="420" ry="230" fill="url(#warm)"/>
<ellipse cx="700" cy="380" rx="380" ry="170" fill="url(#fresh)"/>
${parts.join("\n")}
<rect y="${H - 9}" width="${W}" height="9" fill="url(#band)"/>
</svg>
`;
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, svg);
console.log(`wrote ${output} (${(svg.length / 1024).toFixed(1)} KB)`);
