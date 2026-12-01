// The look of the profile figures: the "technical book" of benmacha.tn. Isometric line drawings
// with flat light fills, neutral greys and ink outlines, the green and red accents (green merged
// or done, red under review and names), numbered pins and keys, a running head on top and a
// "Fig. N — …" caption under a thin rule, on an opaque rounded card.
//
// GitHub shows README images through <img>: the card is opaque and the palette follows
// prefers-color-scheme, the night one by default and the day one under (prefers-color-scheme: light).
//
// Fonts: Nunito ExtraBold, Mulish Regular and Bold, JetBrains Mono Regular (SIL Open Font
// License 1.1, see fonts/OFL-*.txt). Each figure embeds only the faces it uses, cut down to the
// characters it prints (font-subset.mjs).

import { readFileSync } from "node:fs";
import { subsetWoff } from "./font-subset.mjs";

const here = (name) => new URL(name, import.meta.url);
// face class → [family, weight, file]
const FACES = {
  h: ["Nunito", 800, "Nunito-ExtraBold.ttf"],
  tx: ["Mulish", 400, "Mulish-Regular.ttf"],
  b: ["Mulish", 700, "Mulish-Bold.ttf"],
  mono: ["JetBrains Mono", 400, "JetBrainsMono-Regular.ttf"],
};
const ttf = {};
const fontOf = (file) => (ttf[file] ||= readFileSync(here(`./fonts/${file}`)));

// Night (default) and day tokens: card, inks, the drawing (outline, faces of a neutral solid),
// and per accent: its stroke (--X), its text ink (--X-ink) and the faces of a solid in it.
// The palette of the book (night and day): neutral greys, ink outlines, Pepprio red and green.
const NIGHT = `--panel:#141922;--ink:#eef1f5;--ink2:#b6bdc8;--muted:#8a93a3;--rule:#252c38;--line:#c9d1dd;--slab:#161c26;
--top:#1c2330;--side:#121822;--side2:#0f141c;--hole:#0b0f15;--red-ink:#ff5d52;--green-ink:#7bc313;
--g-top:#1f2c14;--g-side:#19240f;--g-side2:#141d0c;--r-top:#2c1718;--r-side:#241315;--r-side2:#1d0f11`;
const DAY = `--panel:#fff;--ink:#14171c;--ink2:#3d434d;--muted:#5f6672;--rule:#dcdcd6;--line:#14171c;--slab:#ecece6;
--top:#fff;--side:#f1f1ec;--side2:#e4e4dc;--hole:#d6d6ce;--red-ink:#c4261e;--green-ink:#3d7a00;
--g-top:#eef7df;--g-side:#e1efca;--g-side2:#d3e6b4;--r-top:#fdeceb;--r-side:#f9dcda;--r-side2:#f2c9c6`;
// The tones the scenes name, mapped onto it: "sap" is the green (merged, done), "ber" and "pol"
// the red (under review, names), "leaf" and "ink" the neutral ink.
const TONES = `--sap:var(--green);--sap-ink:var(--green-ink);--sap-t:var(--g-top);--sap-s:var(--g-side);--sap-s2:var(--g-side2);
--ber:var(--red);--ber-ink:var(--red-ink);--ber-t:var(--r-top);--ber-s:var(--r-side);--ber-s2:var(--r-side2);
--pol:var(--red);--pol-ink:var(--red-ink);--pol-t:var(--r-top);--pol-s:var(--r-side);--pol-s2:var(--r-side2);
--leaf:var(--ink);--leaf-t:var(--top);--leaf-s:var(--side);--leaf-s2:var(--side2);--ink-t:var(--top);--frame:var(--rule)`;
const FIXED = `--red:#ec3b33;--green:#7bc313;--f-head:Nunito,"Segoe UI",system-ui,sans-serif;--f-text:Mulish,"Segoe UI",system-ui,sans-serif;
--f-mono:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;

// Every rule; the ones whose classes a figure does not use are left out of its file.
const RULES = `.bk{${FIXED};${TONES};${NIGHT}}
@media (prefers-color-scheme:light){.bk{${DAY}}}
.frame{fill:var(--panel);stroke:var(--frame)}
.rule{stroke:var(--rule)}
.h{font-family:var(--f-head);font-weight:800}.tx{font-family:var(--f-text)}.b{font-family:var(--f-text);font-weight:700}.mono{font-family:var(--f-mono)}
.ink{fill:var(--ink)}.ink2{fill:var(--ink2)}.muted{fill:var(--muted)}.pnl{fill:var(--panel)}
.gr,.sap{fill:var(--sap-ink)}.rd,.ber{fill:var(--ber-ink)}.pol{fill:var(--pol-ink)}
.logo{fill:var(--ink)}
.bx{--t:var(--top);--s1:var(--side);--s2:var(--side2);--l:var(--line)}
.m-s{--t:var(--slab)}
.m-g,.m-sap{--t:var(--sap-t);--s1:var(--sap-s);--s2:var(--sap-s2);--l:var(--sap)}
.m-r,.m-ber{--t:var(--ber-t);--s1:var(--ber-s);--s2:var(--ber-s2);--l:var(--ber)}
.m-pol{--t:var(--pol-t);--s1:var(--pol-s);--s2:var(--pol-s2);--l:var(--pol)}
.m-leaf{--t:var(--leaf-t);--s1:var(--leaf-s);--s2:var(--leaf-s2)}
.m-o{--l:var(--pol)}.m-leaf .hole{fill:var(--leaf-s2)}
.f1{fill:var(--s2)}.f2{fill:var(--s1)}.tp{fill:var(--t)}.hole{fill:var(--hole)}
.ed{fill:none;stroke:var(--l);stroke-width:1.2;stroke-linejoin:round;stroke-linecap:round}
.ln{fill:none;stroke:var(--line);stroke-width:.75;stroke-linecap:round;stroke-linejoin:round}
.ln.mu{stroke:var(--muted)}.ln.ru{stroke:var(--rule)}
.ln.g,.ln.sap{stroke:var(--sap);stroke-width:1.2}.ln.r,.ln.ber{stroke:var(--ber);stroke-width:1.2}.ln.pol{stroke:var(--pol);stroke-width:1.2}
.ed,.ln,.frame,.rule,.lead{vector-effect:non-scaling-stroke}
.dot{fill:var(--line)}.dot.g,.dot.sap{fill:var(--sap)}.dot.r,.dot.ber{fill:var(--ber)}.dot.pol{fill:var(--pol)}
.pt{fill:none;stroke:var(--line);stroke-linecap:round}.pt.mu{stroke:var(--muted)}.pt.sap{stroke:var(--sap)}.pt.pol{stroke:var(--pol)}.pt.ber{stroke:var(--ber)}
.co{fill:var(--panel);stroke:var(--muted);stroke-width:.9}
.lead{fill:none;stroke:var(--muted);stroke-width:.9}
.pin{stroke:var(--panel);stroke-width:1.6}.pin.sap,.pin.g{fill:var(--sap)}.pin.pol{fill:var(--pol)}.pin.ber,.pin.r{fill:var(--ber)}.pin.leaf{fill:var(--leaf)}.ln.ink{stroke:var(--ink)}.pt.ink{stroke:var(--ink)}
.flow{stroke-dasharray:4 4}
@keyframes flow{to{stroke-dashoffset:-16}}
@media (prefers-reduced-motion:no-preference){.flow{animation:flow 1.6s linear infinite}}`;

// Splits a stylesheet into its top-level blocks ("sel{…}" or "@media …{…{…}}").
function blocks(css) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) {
      out.push(css.slice(start, i + 1).trim());
      start = i + 1;
    }
  }
  return out.filter(Boolean);
}
// Keeps the rules whose class selectors are all used in the body (rules without a class stay).
function prune(css, used) {
  const keep = [];
  for (const block of blocks(css)) {
    const at = block.indexOf("{");
    const head = block.slice(0, at);
    if (head.startsWith("@keyframes")) {
      keep.push(block);
      continue;
    }
    if (head.startsWith("@")) {
      const inner = prune(block.slice(at + 1, -1), used);
      if (inner) keep.push(`${head}{${inner}}`);
      continue;
    }
    const sels = head.split(",").filter((sel) => [...sel.matchAll(/\.([\w-]+)/g)].every(([, c]) => used.has(c)));
    if (sels.length) keep.push(`${sels.join(",")}${block.slice(at)}`);
  }
  // keyframes only when an animation still names them
  const text = keep.join("\n");
  return keep.filter((b) => !b.startsWith("@keyframes") || new RegExp(`animation:[^;}]*\\b${b.match(/@keyframes ([\w-]+)/)[1]}\\b`).test(text)).join("\n");
}

const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const faceOf = (cls) => (cls || "").split(/\s+/).find((c) => FACES[c]);
// The characters printed in each face: <text class> and <tspan class> (a tspan without a face
// takes its text's). A face class sits only on text and tspan elements.
function charsByFace(svg) {
  const chars = {};
  const add = (face, s) => face && (chars[face] = (chars[face] || "") + unesc(s));
  for (const [, attrs, inner] of svg.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const face = faceOf(/class="([^"]*)"/.exec(attrs)?.[1]) || (/font-family="ui-monospace/.test(attrs) ? null : "tx");
    let rest = inner;
    for (const [all, tattrs, tinner] of inner.matchAll(/<tspan\b([^>]*)>([^<]*)<\/tspan>/g)) {
      add(faceOf(/class="([^"]*)"/.exec(tattrs)?.[1]) || face, tinner);
      rest = rest.replace(all, "");
    }
    add(face, rest.replace(/<[^>]*>/g, ""));
  }
  return chars;
}

// The stylesheet of one figure: the faces it prints, then the rules it uses.
export function styleFor(svg) {
  const used = new Set(["bk"]);
  for (const [, list] of svg.matchAll(/class="([^"]*)"/g)) for (const c of list.split(/\s+/)) used.add(c);
  const chars = charsByFace(svg);
  const fonts = Object.entries(chars)
    .map(([face, text]) => {
      const [family, weight, file] = FACES[face];
      // kerning only for the headings: at text sizes it does not show, and it weighs as much as the glyphs
      const woff = subsetWoff(fontOf(file), [...new Set(text + " ")].join(""), { kern: face === "h" }).toString("base64");
      return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff;base64,${woff}) format("woff");font-display:block}`;
    })
    .join("");
  return fonts + prune(RULES, used).replace(/\n/g, "");
}

export const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (v) => Math.round(v * 10) / 10;

// Places a drawing built by one of the scene modules (an <svg viewBox> string) at x, y, width w.
export function place(svg, x, y, w) {
  const [, vw, vh] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const h = (w * vh) / vw;
  return {
    h,
    svg: svg.replace(/^<svg [^>]*?viewBox="0 0 ([\d.]+) ([\d.]+)"[^>]*>/, (_m, a, b) => `<svg x="${x}" y="${y}" width="${f(w)}" height="${f(h)}" viewBox="0 0 ${a} ${b}" overflow="visible">`),
  };
}

// The book page: rounded card, running head (author and volume left, chapter and title right),
// a rule with a short sap mark, the body, a rule and the caption "Fig. N — …" (plus a note).
export function page({ width, height, fig, chapter, title, caption, note = "", body, label, heading, css = "" }) {
  const head = `<text x="24" y="31"><tspan class="h ink" font-size="14.5">Ben Macha </tspan><tspan class="h rd" font-size="14.5">Ali</tspan><tspan class="mono muted" font-size="11" dx="9">vol. ${new Date().getUTCFullYear()}</tspan></text>`
    + `<text x="${width - 24}" y="31" text-anchor="end"><tspan class="mono muted" font-size="11">${esc(chapter)}</tspan><tspan class="mono muted" font-size="11"> · </tspan><tspan class="h ink2" font-size="12.5">${esc(title)}</tspan></text>`
    + `<path class="rule" d="M24 44H${width - 24}"/>`;
  const foot = `<path class="rule" d="M24 ${height - 40}H${width - 24}"/>`
    + `<text class="mono muted" x="24" y="${height - 17}" font-size="11.5"><tspan class="ink2">Fig. ${fig}</tspan> — ${esc(caption)}</text>`
    + (note ? `<text class="mono muted" x="${width - 24}" y="${height - 17}" font-size="11" text-anchor="end">${esc(note)}</text>` : "");
  let local = css;
  const drawn = body.replace(/<style>([\s\S]*?)<\/style>/g, (_m, c) => ((local += c), ""));
  const inner = `<rect class="frame" x=".5" y=".5" width="${width - 1}" height="${height - 1}" rx="14"/>${head}${drawn}${foot}`;
  const style = styleFor(inner) + local.replace(/\n/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" class="bk" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">`
    + `<title>${esc(heading)}</title><style>${style}</style>${inner}</svg>\n`;
}

// A numbered pin set right on a part (no leader line): a filled disc in the accent, the number
// in the card colour, standing on a short stem when `stem` is given. The same pin opens the key line that names the part.
export function pin(n, [x, y], tone = "sap", r = 7.5, stem = 0) {
  const foot = stem ? `<path class="ln ${tone}" d="M${f(x)} ${f(y)}v${-stem}"/><circle class="dot ${tone}" cx="${f(x)}" cy="${f(y)}" r="1.6"/>` : "";
  y -= stem;
  return `${foot}<circle class="pin ${tone}" cx="${f(x)}" cy="${f(y)}" r="${r}"/><text class="mono pnl" x="${f(x)}" y="${f(y + r * 0.45)}" font-size="${f(r * 1.25)}" text-anchor="middle">${n}</text>`;
}
// A numbered callout with a leader (kept for the GitHub stats figure).
export function callout(n, [px, py], [lx, ly], text, { anchor = "start" } = {}) {
  const dir = anchor === "end" ? -1 : 1;
  const r = 8;
  return `<path class="lead" d="M${f(px)} ${f(py)}L${f(lx - dir * r)} ${f(ly)}"/><circle class="dot" cx="${f(px)}" cy="${f(py)}" r="1.6"/>`
    + `<circle class="co" cx="${f(lx)}" cy="${f(ly)}" r="${r}"/>`
    + (n === "" ? `<circle class="dot sap" cx="${f(lx)}" cy="${f(ly)}" r="3"/>` : `<text class="mono ink2" x="${f(lx)}" y="${f(ly + 3.4)}" font-size="9.5" text-anchor="middle">${n}</text>`)
    + `<text class="tx ink2" x="${f(lx + dir * (r + 5))}" y="${f(ly + 4)}" font-size="11.5" text-anchor="${anchor}">${esc(text)}</text>`;
}
// A key line: pins with their labels, laid left to right from x at baseline y; returns the svg
// and the width used. items: [{ n, label, tone }], or { swatch: true, label, tone } for a colour key
export function keyLine(items, x, y, { gap = 22, size = 11.5, charW = 0.53 } = {}) {
  let cx = x;
  const out = [];
  for (const it of items) {
    if (it.swatch) out.push(`<rect x="${f(cx + 1.5)}" y="${f(y - 10)}" width="12" height="12" rx="2.5" fill="var(--${it.tone}-t)" stroke="var(--${it.tone})" stroke-width="1.2"/>`);
    else out.push(pin(it.n, [cx + 7.5, y - 4], it.tone || "sap"));
    out.push(`<text class="tx ink2" x="${f(cx + 20)}" y="${y}" font-size="${size}">${esc(it.label)}</text>`);
    cx += 20 + it.label.length * size * charW + gap;
  }
  return { svg: out.join(""), width: cx - gap - x };
}

// The width of a text in one of the faces, in units of its font size (a close estimate).
const NARROW = /[iljI.,:;'|!·]/;
const WIDE = /[mwMW@%]/;
export function textWidth(text, size, face = "tx") {
  if (face === "mono") return text.length * size * 0.6;
  let w = 0;
  for (const c of String(text)) w += NARROW.test(c) ? 0.27 : WIDE.test(c) ? 0.82 : /[A-Z0-9]/.test(c) ? 0.64 : c === " " ? 0.26 : 0.52;
  return w * size * (face === "h" || face === "b" ? 1.06 : 1);
}

// Path data in relative moves, in tenths of a unit: "M51.8 177L50.5 177.9" becomes "M51.8 177-1.3.9".
const num = (tenths) => (tenths / 10).toString().replace(/^(-?)0\./, "$1.");
function relative(d) {
  let out = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let last = "";
  const push = (text) => {
    if (/[\d.]$/.test(out) && !(text.startsWith("-") || (text.startsWith(".") && /\.\d*$/.test(out.split(/[ a-zA-Z-]/).pop() ?? "")))) out += " ";
    out += text;
  };
  for (const [, cmd, args] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (cmd === "Z") {
      out += "z";
      cx = sx;
      cy = sy;
      last = "z";
      continue;
    }
    const n = args.trim().split(/[ ,]+|(?=-)/).filter(Boolean).map((v) => Math.round(Number(v) * 10));
    for (let i = 0; i + 1 < n.length; i += 2) {
      const [x, y] = [n[i], n[i + 1]];
      const first = !out;
      const move = cmd === "M" && i === 0;
      if (first) {
        out += "M";
        push(num(x));
        push(num(y));
        last = "M";
      } else {
        const letter = move ? "m" : "l";
        if (letter !== last && !(letter === "l" && last === "m")) out += letter;
        push(num(x - cx));
        push(num(y - cy));
        last = letter === "m" ? "m" : "l";
      }
      cx = x;
      cy = y;
      if (move) {
        sx = x;
        sy = y;
      }
    }
  }
  return out;
}

// Relative path data keeps the files small; the drawing is unchanged. Other numbers (circles,
// text positions, matrices) are cut to the precision the eye can see.
export const compact = (text) =>
  text
    .replace(/ d="(M[MLZ0-9 .-]*)"/g, (_, d) => ` d="${relative(d)}"`)
    .replace(/ (cx|cy|x|y|r)="(-?\d+\.\d{2,})"/g, (_, a, v) => ` ${a}="${Math.round(Number(v) * 10) / 10}"`)
    .replace(/matrix\(([^)]*)\)/g, (_, m) => `matrix(${m.split(/[ ,]+/).map((v, i) => +Number(v).toFixed(i < 4 ? 3 : 1)).join(" ")})`);
