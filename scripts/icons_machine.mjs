#!/usr/bin/env node
// Draws the small section icons of the README (about 20 px) in the style of the figures: tiny
// isometric objects with the same palette, light and dark: organizations (a house), stack (three
// modules), packages (a crate with its parcel), contributions (a card drawer with its tabs),
// stats (three blocks), portfolio (a framed picture on its stand), contact (an envelope).
// Transparent, no text, so they sit next to a heading on either GitHub theme.
//
// Usage: node scripts/icons_machine.mjs [out dir]   (default profile-contrib/icons)
// Node 20+, built-ins only. The figure kit is in scripts/anatomy-book/.

import { writeFileSync, mkdirSync } from "node:fs";
import * as k from "./anatomy-book/iso-kit.mjs";
import { fitBox, kit } from "./anatomy-book/draw.mjs";
import { compact, styleFor } from "./anatomy-book/theme.mjs";

const dir = process.argv[2] || "profile-contrib/icons";
const S = 40; // drawn on a 40 grid, shown at 20 px; the strokes keep their pixel width

// Each icon: the points that bound it, and a function drawing it with the kit.
const ICONS = {
  organizations: {
    bounds: [...k.boxCorners({ x: 0, y: 0, w: 14, d: 12 }, 0, 10), [7, 6, 16]],
    draw: ({ box, poly, line, seg }) => {
      const roof = [[-1, 13, 9], [15, 13, 9], [15, 6, 15], [-1, 6, 15]];
      const gable = [[14, 0, 10], [14, 12, 10], [14, 6, 15]];
      return box({ x: 0, y: 0, w: 14, d: 12 }, 0, 10, "", line(seg([5, 12, 0], [5, 12, 5.5]) + seg([9, 12, 0], [9, 12, 5.5]) + seg([5, 12, 5.5], [9, 12, 5.5])))
        + `<g class="bx m-pol"><path class="f2" d="${poly(gable)}"/><path class="tp" d="${poly(roof)}"/><path class="ed" d="${poly(roof)}${poly(gable)}"/></g>`;
    },
  },
  stack: {
    bounds: k.boxCorners({ x: 0, y: 0, w: 14, d: 10 }, 0, 13.5),
    draw: ({ box }) => ["m-sap", "m-pol", "m-ber"].reverse().map((m, i) => box({ x: 0, y: 0, w: 14, d: 10 }, i * 4.5, 4, m)).join(""),
  },
  packages: {
    bounds: [...k.boxCorners({ x: 0, y: 0, w: 14, d: 11 }, 0, 12)],
    draw: ({ box, line, seg }) =>
      box({ x: 0, y: 0, w: 14, d: 11 }, 0, 8, "", line(seg([0, 11, 4], [14, 11, 4]) + seg([14, 0, 4], [14, 11, 4]), "mu"))
      + box({ x: 3, y: 2.5, w: 8, d: 6 }, 8, 4, "m-sap", line(seg([7, 2.5, 12], [7, 8.5, 12]), "sap"))
      + box({ x: 3, y: 11, w: 8, d: 0.6 }, 1.5, 3.5, "m-pol"),
  },
  contributions: {
    bounds: [...k.boxCorners({ x: 0, y: 0, w: 14, d: 12 }, 0, 12)],
    draw: ({ box, poly }) => {
      const card = (y, tab, m) => `<g class="bx"><path class="tp" d="${poly([[2, y, 3], [12, y, 3], [12, y, 10], [2, y, 10]])}"/><path class="ln" d="${poly([[2, y, 3], [12, y, 3], [12, y, 10], [2, y, 10]])}"/></g><g class="bx ${m}"><path class="tp" d="${poly([[tab, y, 10], [tab + 4, y, 10], [tab + 4, y, 12], [tab, y, 12]])}"/><path class="ed" d="${poly([[tab, y, 10], [tab + 4, y, 10], [tab + 4, y, 12], [tab, y, 12]])}"/></g>`;
      return box({ x: 0, y: 0, w: 14, d: 12 }, 0, 3, "m-leaf") + card(3, 3, "m-sap") + card(6, 7.5, "m-pol") + card(9, 3, "m-sap") + box({ x: 0, y: 11, w: 14, d: 1 }, 0, 6, "m-leaf");
    },
  },
  stats: {
    bounds: [...k.boxCorners({ x: 0, y: 0, w: 15, d: 5 }, 0, 14)],
    draw: ({ box }) => box({ x: 0, y: 0, w: 4, d: 5 }, 0, 6, "") + box({ x: 5.5, y: 0, w: 4, d: 5 }, 0, 10, "m-sap") + box({ x: 11, y: 0, w: 4, d: 5 }, 0, 14, "m-sap"),
  },
  portfolio: {
    bounds: [...k.boxCorners({ x: 0, y: 0, w: 14, d: 8 }, 0, 14)],
    draw: ({ box, poly, at }) => {
      const pic = [[2.5, 4, 4], [11.5, 4, 4], [11.5, 4, 12], [2.5, 4, 12]];
      const hill = [[3.5, 4, 5.5], [6.5, 4, 9], [8.5, 4, 7], [10.5, 4, 10]];
      return box({ x: 2, y: 4, w: 4, d: 4 }, 0, 1.5, "m-s") + box({ x: 8, y: 4, w: 4, d: 4 }, 0, 1.5, "m-s")
        + box({ x: 1, y: 2, w: 12, d: 2 }, 2.5, 11, "m-ber", `<path class="hole" d="${poly(pic)}"/><path class="ln sap" d="${k.pathOf(hill.map(at))}"/>`);
    },
  },
  contact: {
    bounds: [...k.boxCorners({ x: 0, y: 0, w: 15, d: 10 }, 0, 3)],
    draw: ({ box, line, seg }) => box({ x: 0, y: 0, w: 15, d: 10 }, 0, 2.5, "m-sap", line(seg([0, 0, 2.5], [7.5, 5.5, 2.5]) + seg([15, 0, 2.5], [7.5, 5.5, 2.5]), "sap")),
  },
};

mkdirSync(dir, { recursive: true });
for (const [name, icon] of Object.entries(ICONS)) {
  const P = fitBox(icon.bounds, S, S, { pad: 3, azimuth: 45 });
  const body = icon.draw(kit(P));
  const svg = compact(`<svg xmlns="http://www.w3.org/2000/svg" class="bk" width="20" height="20" viewBox="0 0 ${S} ${S}" role="img" aria-label="${name}"><style>${styleFor(body)}</style>${body}</svg>\n`);
  writeFileSync(`${dir}/${name}.svg`, svg);
  console.log(`wrote ${dir}/${name}.svg (${Buffer.byteLength(svg)} B)`);
}
