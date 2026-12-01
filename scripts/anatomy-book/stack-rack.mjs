// The tech stack as an equipment rack: a cabinet on a plinth with four shelves of modules, one per
// technology, each with its logo and name on a front plate and a status lamp. Every module wears
// its section's colour (tone), a tape along its plate; a coloured label strip on the rail under the
// shelf carries the section pin, name and count; a divider separates two sections sharing a shelf,
// and the lamp of the tool used every day glows pollen.
//
// stackRack({ shelves, lit, logoMark, width }) → { svg, width, height, litPoint }
//   shelves: [[{ label, tone, items: [[name, logo]] }]] (top shelf first; tone "sap" | "pol" | "ber" | "")

import * as k from "./iso-kit.mjs";
import { esc, fitWidth, fix, kit } from "./draw.mjs";
import { pin } from "./theme.mjs";

// One colour per side of the work: server (backend, database) sap, client (frontend) pollen,
// operations (devops) berry, the workbench tools (IDE) neutral.
export const toneOf = (label) => (/back|data|api|server/i.test(label) ? "sap" : /front|mobile|ui/i.test(label) ? "pol" : /ops|cloud|infra/i.test(label) ? "ber" : "");

export function stackRack({ shelves, lit = "", logoMark, width = 796 }) {
  const CW = 62;
  const CH = 38;
  const CD = 22;
  const GAP = 4;
  const PITCH = CW + GAP;
  const SPLIT = 16;
  const SLOTS = 10;
  const MARGIN = 8;
  const IW = MARGIN * 2 + SLOTS * PITCH - GAP;
  const DEPTH = 40;
  const SIDE = 10;
  const BOARD = 3;
  const RAIL_H = 16;
  const ROW = CH + 4 + RAIL_H;
  const BASE0 = 22;
  const baseOf = (row) => BASE0 + (shelves.length - 1 - row) * ROW;
  const TOP = baseOf(0) + CH + 6;
  const PLINTH = { x: -SIDE - 6, y: -DEPTH - 6, w: IW + SIDE * 2 + 12, d: DEPTH + 14 };

  const { P, height } = fitWidth([...k.boxCorners(PLINTH, -8, 0), ...k.boxCorners({ x: -SIDE, y: -DEPTH, w: IW + 2 * SIDE, d: DEPTH }, 0, TOP + 6)], width, { pad: 4, azimuth: 86, elevation: 24 });
  const { at, poly, seg, box, line, faceText, dots } = kit(P);
  const out = [];

  // plinth on feet, back panel, left side
  for (const x of [PLINTH.x + 10, PLINTH.x + PLINTH.w - 22]) out.push(box({ x, y: PLINTH.y + PLINTH.d - 12, w: 12, d: 8 }, -12, 4, "m-s"));
  out.push(box(PLINTH, -8, 8, "m-s"));
  out.push(line(seg([PLINTH.x, PLINTH.y + PLINTH.d, -4], [PLINTH.x + PLINTH.w, PLINTH.y + PLINTH.d, -4]), "ru"));
  out.push(box({ x: 0, y: -DEPTH, w: IW, d: 2 }, 0, TOP, "m-s"));
  out.push(box({ x: -SIDE, y: -DEPTH, w: SIDE, d: DEPTH }, 0, TOP));

  const rows = [];
  let tagNo = 0;
  let litPoint = null;
  shelves.forEach((groups, row) => {
    const base = baseOf(row);
    const parts = [];
    // shelf board
    parts.push(box({ x: 0, y: -DEPTH + 2, w: IW, d: DEPTH - 2 }, base - BOARD, BOARD, "m-s"));
    let x = MARGIN;
    const tags = [];
    const screws = [];
    groups.forEach((g, gi) => {
      if (gi > 0) {
        parts.push(box({ x: x - GAP + SPLIT / 2 - 1.5, y: -DEPTH + 4, w: 3, d: DEPTH - 6 }, base, CH));
        x += SPLIT;
      }
      const x0 = x;
      const tone = g.tone || "";
      for (const [name, logo] of g.items) {
        const plan = { x, y: -CD - 1, w: CW, d: CD };
        const front = plan.y + plan.d;
        const plate = poly([[x + 4, front, base + 4], [x + CW - 4, front, base + 4], [x + CW - 4, front, base + CH - 4], [x + 4, front, base + CH - 4]]);
        for (const [u, z] of [[x + 2, base + 2], [x + CW - 2, base + 2], [x + 2, base + CH - 2], [x + CW - 2, base + CH - 2]]) screws.push([u, front, z]);
        const m = k.sideMatrix([x + CW / 2, front], base + CH, P, "left");
        const lamp = at([x + CW - 8, front, base + CH - 8]);
        const on = name === lit;
        // the module in its section's colour; a colour tape along the top of the plate
        const tape = poly([[x + 4, front, base + CH - 4], [x + CW - 4, front, base + CH - 4], [x + CW - 4, front, base + CH - 6.5], [x + 4, front, base + CH - 6.5]]);
        parts.push(box(plan, base, CH, tone ? `m-${tone}` : "", `<path class="pnl" d="${plate}"/>${tone ? `<path class="tape ${tone}" d="${tape}"/>` : ""}<path class="ln mu" d="${plate}"/>`));
        parts.push(`<g transform="${m}">${logoMark(logo, -7, 8, 14, "logo")}<text class="tx ink" x="0" y="${CH - 8}" text-anchor="middle" font-size="${fix(Math.min(8.2, 92 / name.length))}">${esc(name)}</text></g>`);
        if (on) {
          parts.push(`<circle class="glow" cx="${fix(lamp[0])}" cy="${fix(lamp[1] + 1)}" r="5"/><circle class="dot pol lamp" cx="${fix(lamp[0])}" cy="${fix(lamp[1] + 1)}" r="2.2"/>`);
          litPoint = [lamp[0], lamp[1] + 1];
        } else parts.push(`<circle class="co" cx="${fix(lamp[0])}" cy="${fix(lamp[1] + 1)}" r="1.5"/>`);
        x += PITCH;
      }
      tags.push({ label: g.label, n: g.items.length, x0, x1: x - GAP, no: ++tagNo, tone });
    });
    parts.push(dots(screws, 0.75));
    // empty slots: guide lines on the board
    const guides = [];
    for (let gx = x; gx + CW <= IW - MARGIN + 1; gx += PITCH) guides.push(k.lineOnTop([gx + 4, -2], [gx + 4, -DEPTH + 4], base, P), k.lineOnTop([gx + CW - 4, -2], [gx + CW - 4, -DEPTH + 4], base, P));
    parts.push(line(guides.join(""), "ru"));
    // rail under the shelf: one coloured label strip per section, with its pin, name and count
    const strip = { x: 0, y: -1, w: IW, d: 2 };
    parts.push(box(strip, base - RAIL_H, RAIL_H - BOARD));
    for (const t of tags) {
      const z0 = base - RAIL_H + 2;
      const z1 = base - BOARD - 1.5;
      const label = poly([[t.x0, 1, z0], [t.x1, 1, z0], [t.x1, 1, z1], [t.x0, 1, z1]]);
      parts.push(`<g class="bx${t.tone ? " m-" + t.tone : ""}"><path class="tp" d="${label}"/><path class="ed" d="${label}"/></g>`);
      const [cx, cy] = at([t.x0 + 7, 1, (z0 + z1) / 2]);
      parts.push(pin(t.no, [cx, cy], t.tone || "leaf", 4.8));
      parts.push(faceText("y", 1, t.x0 + 15, (z0 + z1) / 2 - 2.6, `${t.label.toUpperCase()} · ${t.n}`, { size: 7.4, cls: `mono ${t.tone || "ink2"}`, anchor: "start" }));
    }
    rows.push(parts.join(""));
  });
  // bottom rows first: they sit behind the rails of the rows above on screen
  out.push(...rows.reverse());

  // top panel and right side
  out.push(box({ x: -SIDE, y: -DEPTH, w: IW + SIDE * 2, d: DEPTH + 1 }, TOP - 4, 6));
  const holes = [];
  for (let z = 8; z < TOP - 8; z += 6) holes.push([IW + SIDE, -6, z]);
  out.push(box({ x: IW, y: -DEPTH, w: SIDE, d: DEPTH }, 0, TOP - 4, "", dots(holes, 0.7)));

  const css = `.tape.sap{fill:var(--sap)}.tape.pol{fill:var(--pol)}.tape.ber{fill:var(--ber)}.glow{fill:var(--pol);opacity:.28}@keyframes lamp{0%,100%{opacity:1}50%{opacity:.4}}@media (prefers-reduced-motion:no-preference){.lamp,.glow{animation:lamp 2.4s ease-in-out infinite}}`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><style>${css}</style>${out.join("")}</svg>`, width, height, litPoint };
}
