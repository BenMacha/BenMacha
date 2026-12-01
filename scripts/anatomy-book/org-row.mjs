// The organizations and projects as a street of lots on one long base plate, linked by dashed
// paths: Pepprio is a restaurant with a striped awning, a service counter and a till (restaurant
// order management); Pignelle a real-estate agency under a gable roof with a "for sale" board;
// the personal workshop a shed with a roller door and a workbench with a screen and a lamp;
// nervure a studio under a sawtooth roof of north lights, a chart in its show window and the
// leaf logo on its sign; the open source work an apartment building with one window per pull
// request (one floor per project, its logo on the facade: lit sap merged, pollen under review,
// berry closed without merge); and a garden with one raised bed per section of the tech stack,
// one plant per technology, a tree for the one used every day.
//
// orgRow({ lots: [{ kind, plate, ... }], logoMark, width }) → { svg, width, height, points }
//   kind "restaurant" | "agency" | "workshop" | "studio" | "apartments" | "garden"
//   studio: { charts, downloads }; apartments: { projects: [{ logo, prs: ["merged" | "open" | "closed"] }] };
//   garden: { groups: [{ tone, items: [[name, logo]] }], lit }
//   points: one anchor per lot (its roof), for the numbered pins.

import * as k from "./iso-kit.mjs";
import { fitWidth, fix, kit } from "./draw.mjs";

// one accent per kind of lot, shared with the ledger of the figure
export const TONE = { restaurant: "ber", agency: "pol", workshop: "sap", studio: "sap", apartments: "leaf", garden: "sap" };
// the width of each lot along the street
const SLOTS = { restaurant: 100, agency: 100, workshop: 100, studio: 100, apartments: 92, garden: 118 };
const NERVURE_LEAF = "M18 110C10 52 46 14 114 14C118 82 78 118 18 110Z";
const NERVURE_LINE = "M18 110L46 82L58 90L80 56L92 62L108 22";

export function orgRow({ lots = [], logoMark = () => "", width = 560 } = {}) {
  const kinds = lots.map((l) => l.kind);
  const widths = kinds.map((kind) => SLOTS[kind] || 100);
  const SPAN = widths.reduce((a, b) => a + b, 0);
  const BASE = { x: -SPAN / 2 - 6, y: -56, w: SPAN + 12, d: 116 };
  const REST_H = 36;
  const AG_H = 30;
  const RIDGE = 18;
  const SHOP_H = 34;
  const FLOOR = 7;
  const tower = lots.find((l) => l.kind === "apartments");
  const towerH = tower ? 14 + towerRows(tower.projects || []).length * FLOOR + 8 : 0;

  const { P, height } = fitWidth([...k.boxCorners(BASE, -7, 0), [BASE.x + 20, -18, AG_H + RIDGE + 4], [BASE.x + 20, -40, REST_H + 10], [0, -40, towerH + 20]], width, { pad: 6, azimuth: 58 });
  const { at, poly, seg, box, cyl, line, faceText, dots } = kit(P);
  const dot = ([x, y, z], r = 1, cls = "dot") => {
    const [sx, sy] = at([x, y, z]);
    return `<circle class="${cls}" cx="${fix(sx)}" cy="${fix(sy)}" r="${r}"/>`;
  };
  const rectY = (y, x0, z0, w, h) => poly([[x0, y, z0], [x0 + w, y, z0], [x0 + w, y, z0 + h], [x0, y, z0 + h]]);
  const rectX = (x, y0, z0, d, h) => poly([[x, y0, z0], [x, y0 + d, z0], [x, y0 + d, z0 + h], [x, y0, z0 + h]]);
  // a ball (a tree crown, a shrub): a disc in the side tone of `mat`, a lighter cap towards the light
  const ball = (p, rz, mat = "m-sap") => {
    const [cx, cy] = at(p);
    const r = (at(p)[1] - at([p[0], p[1], p[2] + rz])[1]) / Math.cos((30 * Math.PI) / 180);
    return `<g class="bx ${mat}"><circle class="ball" cx="${fix(cx)}" cy="${fix(cy)}" r="${fix(r)}"/><circle class="tp" cx="${fix(cx - r * 0.24)}" cy="${fix(cy - r * 0.3)}" r="${fix(r * 0.55)}"/></g>`;
  };
  // a logo standing on a face: centred at u, its top at z, `size` units square
  // each logo is defined once and placed with <use>
  const defs = new Map();
  const logoOn = (face, at0, u, z, size, key) => {
    const id = `lg-${String(key).replace(/[^\w-]/g, "")}`;
    if (!defs.has(id)) defs.set(id, `<g id="${id}">${logoMark(key, 0, 0, 24, "logo")}</g>`);
    return `<g transform="${k.sideMatrix(face === "y" ? [u, at0] : [at0, -u], z, P, face === "y" ? "left" : "right")}"><use href="#${id}" transform="translate(${fix(-size / 2)} 0) scale(${fix(size / 24)})"/></g>`;
  };
  const out = [];

  // base plate, kerb line, corner screws, dashed paths between the doors
  out.push(box(BASE, -7, 7, "m-s"));
  out.push(line(poly([[BASE.x + 6, BASE.y + 6, 0], [BASE.x + BASE.w - 6, BASE.y + 6, 0], [BASE.x + BASE.w - 6, BASE.y + BASE.d - 6, 0], [BASE.x + 6, BASE.y + BASE.d - 6, 0]]), "ru"));
  out.push(line(seg([BASE.x + 10, 44, 0], [BASE.x + BASE.w - 10, 44, 0]), "ru"));
  out.push(dots([[BASE.x + 3, BASE.y + 3, 0], [BASE.x + BASE.w - 3, BASE.y + 3, 0], [BASE.x + 3, BASE.y + BASE.d - 3, 0], [BASE.x + BASE.w - 3, BASE.y + BASE.d - 3, 0]], 1.2));
  const GROUND = out.length;
  const path = (pts, cls) => line(k.pathOf(pts.map(at)), `${cls} flow`);

  // ---------------------------------------------------------------- restaurant
  function restaurant(x0, plate) {
    const B = { x: x0, y: -40 + 4, w: 66, d: 46 };
    const fy = B.y + B.d;
    const face = [];
    face.push(`<path class="ln" d="${rectY(fy, B.x + 8, 0, 14, 19)}"/>`); // door
    face.push(dot([B.x + 19, fy, 10], 0.9));
    face.push(`<path class="ln" d="${rectY(fy, B.x + 28, 7, 30, 12)}${seg([B.x + 43, fy, 7], [B.x + 43, fy, 19])}"/>`); // window
    face.push(`<path class="ln ru" d="${rectX(B.x + B.w, B.y + 8, 10, 14, 12)}${rectX(B.x + B.w, B.y + 26, 10, 14, 12)}"/>`);
    out.push(box(B, 0, REST_H, "", face.join("")));
    out.push(box({ x: B.x - 1, y: B.y - 1, w: B.w + 2, d: B.d + 2 }, REST_H, 3));
    // name plate on the parapet
    out.push(box({ x: B.x + 14, y: fy, w: 38, d: 2 }, REST_H - 8.5, 8));
    out.push(faceText("y", fy + 2, B.x + 33, REST_H - 6.6, plate, { size: Math.min(6.6, 44 / plate.length), cls: "h ber" }));
    // striped awning over the door and window, with its valance
    const z0 = 24;
    const z1 = 18;
    const ax0 = B.x + 4;
    const ax1 = B.x + B.w - 4;
    const ay = fy + 13;
    const stripes = [];
    for (let x = ax0 + 6; x < ax1 - 1; x += 6) stripes.push(seg([x, fy, z0], [x, ay, z1]), seg([x, ay, z1], [x, ay, z1 - 3]));
    out.push(`<g class="bx m-ber"><path class="tp" d="${poly([[ax0, fy, z0], [ax1, fy, z0], [ax1, ay, z1], [ax0, ay, z1]])}"/><path class="f2" d="${poly([[ax0, ay, z1], [ax1, ay, z1], [ax1, ay, z1 - 3], [ax0, ay, z1 - 3]])}"/><path class="ln ber" d="${stripes.join("")}"/><path class="ed" d="${poly([[ax0, fy, z0], [ax1, fy, z0], [ax1, ay, z1], [ax1, ay, z1 - 3], [ax0, ay, z1 - 3], [ax0, ay, z1]])}"/></g>`);
    // service counter with a till, and a bistro table
    out.push(box({ x: B.x + 26, y: fy + 16, w: 34, d: 9 }, 0, 11, "", `<path class="ln ru" d="${seg([B.x + 26, fy + 25, 7], [B.x + 60, fy + 25, 7])}"/>`));
    out.push(box({ x: B.x + 46, y: fy + 17, w: 9, d: 6 }, 11, 5, "m-pol"));
    out.push(line(seg([B.x + 47.5, fy + 23, 13.5], [B.x + 53.5, fy + 23, 13.5]), "pol"));
    out.push(cyl(B.x + 12, fy + 22, 1, 0, 10));
    out.push(cyl(B.x + 12, fy + 22, 7, 10, 1.6, "m-ber"));
    return { door: B.x + 30, front: B.y + B.d, top: at([B.x + 33, B.y + 23, REST_H + 3]) };
  }
  // ---------------------------------------------------------------- agency
  function agency(x0, plate) {
    const B = { x: x0, y: -40 + 0, w: 58, d: 44 };
    const fy = B.y + B.d;
    const face = [];
    face.push(`<path class="ln" d="${rectY(fy, B.x + 22, 0, 14, 21)}"/>`);
    face.push(dot([B.x + 33, fy, 10], 0.9));
    for (const x of [B.x + 6, B.x + 42]) face.push(`<path class="ln" d="${rectY(fy, x, 9, 10, 12)}${seg([x + 5, fy, 9], [x + 5, fy, 21])}${seg([x, fy, 15], [x + 10, fy, 15])}"/>`);
    face.push(`<path class="ln ru" d="${rectX(B.x + B.w, B.y + 12, 9, 10, 12)}${rectX(B.x + B.w, B.y + 26, 9, 10, 12)}"/>`);
    out.push(box(B, 0, AG_H, "", face.join("")));
    // gable roof: front slope and the gable end, red
    const o = 3;
    const mid = B.y + B.d / 2;
    const zt = AG_H + RIDGE;
    const front = [[B.x - o, fy + o, AG_H - 2], [B.x + B.w + o, fy + o, AG_H - 2], [B.x + B.w + o, mid, zt], [B.x - o, mid, zt]];
    const gable = [[B.x + B.w, B.y, AG_H], [B.x + B.w, fy, AG_H], [B.x + B.w, mid, zt - 2]];
    const tiles = [];
    for (let t = 1; t < 4; t++) tiles.push(seg([B.x - o, fy + o - (fy + o - mid) * (t / 4), AG_H - 2 + (zt - AG_H + 2) * (t / 4)], [B.x + B.w + o, fy + o - (fy + o - mid) * (t / 4), AG_H - 2 + (zt - AG_H + 2) * (t / 4)]));
    out.push(`<g class="bx m-pol"><path class="f2" d="${poly(gable)}"/><path class="tp" d="${poly(front)}"/><path class="ln pol" d="${tiles.join("")}"/><path class="ed" d="${poly(front)}${poly(gable)}"/></g>`);
    const [cx0, cy0] = at([B.x + B.w + o, mid, zt]);
    out.push(`<circle class="dot pol" cx="${fix(cx0)}" cy="${fix(cy0)}" r="1.4"/>`);
    // name plate over the door
    out.push(box({ x: B.x + 14, y: fy + 1, w: 30, d: 2 }, 22.5, 6.5));
    out.push(faceText("y", fy + 3, B.x + 29, 24.2, plate, { size: Math.min(5.4, 34 / plate.length), cls: "h ink" }));
    // "for sale" board on a post in front
    const [bx, by] = [B.x + 6, fy + 18];
    out.push(cyl(bx, by, 0.9, 0, 22));
    out.push(line(seg([bx, by, 20], [bx + 18, by, 20])));
    out.push(box({ x: bx + 3, y: by - 1, w: 15, d: 2 }, 9, 10, "m-pol"));
    out.push(faceText("y", by + 1, bx + 10.5, 12.4, "SALE", { size: 4.6, cls: "mono pol" }));
    return { door: B.x + 29, front: B.y + B.d, top: at([B.x + 29, B.y + 22, AG_H + RIDGE]) };
  }
  // ---------------------------------------------------------------- workshop
  function workshop(x0, plate) {
    const B = { x: x0, y: -40 + 0, w: 74, d: 48 };
    const fy = B.y + B.d;
    const face = [];
    const slats = [];
    for (let z = 4; z < 26; z += 3) slats.push(seg([B.x + 6, fy, z], [B.x + 40, fy, z]));
    face.push(`<path class="ln" d="${rectY(fy, B.x + 6, 0, 34, 27)}"/><path class="ln ru" d="${slats.join("")}"/>`);
    face.push(`<path class="ln" d="${rectY(fy, B.x + 48, 10, 20, 15)}${seg([B.x + 58, fy, 10], [B.x + 58, fy, 25])}"/>`);
    face.push(`<path class="ln ru" d="${rectX(B.x + B.w, B.y + 10, 0, 14, 24)}"/>`);
    out.push(box(B, 0, SHOP_H, "", face.join("")));
    out.push(box({ x: B.x - 1, y: B.y - 1, w: B.w + 2, d: B.d + 2 }, SHOP_H, 2.5, "m-sap"));
    // a vent and a small chimney on the roof
    out.push(box({ x: B.x + 12, y: B.y + 10, w: 12, d: 10 }, SHOP_H + 2.5, 4));
    out.push(cyl(B.x + 58, B.y + 14, 3.4, SHOP_H + 2.5, 10, "m-sap"));
    // name plate
    out.push(box({ x: B.x + 8, y: fy + 1, w: 40, d: 2 }, 28, 5.5));
    out.push(faceText("y", fy + 3, B.x + 28, 29.4, plate, { size: Math.min(4.4, 64 / plate.length), cls: "mono ink" }));
    // workbench with a screen, a keyboard and a lamp
    const [wx, wy] = [B.x + 44, fy + 14];
    for (const [x, y] of [[wx + 1, wy + 1], [wx + 25, wy + 1], [wx + 1, wy + 9], [wx + 25, wy + 9]]) out.push(box({ x, y, w: 2, d: 2 }, 0, 12));
    out.push(box({ x: wx, y: wy, w: 28, d: 12 }, 12, 2));
    out.push(box({ x: wx + 8, y: wy + 2, w: 3, d: 3 }, 14, 4));
    out.push(box({ x: wx + 3, y: wy + 3, w: 14, d: 1.5 }, 17, 11, "", `<path class="hole" d="${rectY(wy + 4.5, wx + 4.2, 18.2, 11.6, 8.6)}"/>`));
    out.push(faceText("y", wy + 4.6, wx + 10, 20.6, "</>", { size: 4.6, cls: "mono sap" }));
    out.push(box({ x: wx + 4, y: wy + 7.5, w: 11, d: 3.5 }, 14, 0.8));
    out.push(line(k.pathOf([at([wx + 23, wy + 4, 14]), at([wx + 23, wy + 4, 24]), at([wx + 18, wy + 6, 27])]), ""));
    out.push(cyl(wx + 23, wy + 4, 2.4, 14, 1));
    out.push(dot([wx + 18, wy + 6, 26.5], 2, "dot pol"));
    return { door: B.x + 26, front: B.y + B.d, top: at([B.x + 46, B.y + 30, SHOP_H + 2.5]) };
  }
  // ---------------------------------------------------------------- studio (nervure)
  function studio(x0, plate, lot) {
    const B = { x: x0, y: -40, w: 70, d: 46 };
    const H = 26;
    const fy = B.y + B.d;
    const fx = B.x + B.w;
    const face = [];
    // the show window: a chart drawn on the glass, its line and points in sap
    const W0 = { u: B.x + 22, z: 5, w: 42, h: 16 };
    face.push(`<path class="hole" d="${rectY(fy, W0.u, W0.z, W0.w, W0.h)}"/>`);
    const pts = [[0, 0.1], [0.18, 0.35], [0.3, 0.25], [0.48, 0.62], [0.62, 0.5], [0.8, 0.82], [0.96, 0.7]].map(([a, b]) => [W0.u + 3 + a * (W0.w - 6), fy, W0.z + 2.5 + b * (W0.h - 5)]);
    face.push(line(k.pathOf(pts.map(at)), "sap"));
    face.push(dots(pts.slice(1, -1), 1.3, "sap"));
    face.push(line(seg([W0.u + 2, fy, W0.z + 2], [W0.u + W0.w - 2, fy, W0.z + 2]) + seg([W0.u + 2, fy, W0.z + 2], [W0.u + 2, fy, W0.z + W0.h - 2]), "mu"));
    face.push(`<path class="ln" d="${rectY(fy, W0.u, W0.z, W0.w, W0.h)}"/>`);
    // the door
    face.push(`<path class="ln" d="${rectY(fy, B.x + 6, 0, 12, 19)}"/>`);
    face.push(dot([B.x + 15.5, fy, 10], 0.9));
    out.push(box(B, 0, H, "", face.join("")));
    // a mural on the side wall: the number of chart types, large
    if (lot.charts) {
      out.push(faceText("x", fx, -(B.y + B.d / 2), 9, String(lot.charts), { size: 15, cls: "h sap" }));
      out.push(faceText("x", fx, -(B.y + B.d / 2), 4, "CHART TYPES", { size: 3.8, cls: "mono sap" }));
    }
    // sawtooth roof: teeth along the street, each a slope rising to a glazed north light that
    // faces the end of the street; the front shows the zigzag
    const T = 8;
    const n = 4;
    for (let t = 0; t < n; t++) {
      const x0 = B.x + (B.w * t) / n;
      const x1 = B.x + (B.w * (t + 1)) / n;
      const slope = [[x0, B.y, H], [x0, fy, H], [x1, fy, H + T], [x1, B.y, H + T]];
      const gable = [[x0, fy, H], [x1, fy, H], [x1, fy, H + T]];
      const glass = [[x1, B.y, H], [x1, fy, H], [x1, fy, H + T], [x1, B.y, H + T]];
      const mullions = [];
      for (let v = B.y + 6; v < fy - 2; v += 6) mullions.push(seg([x1, v, H + 0.8], [x1, v, H + T - 0.8]));
      out.push(`<g class="bx m-sap"><path class="tp" d="${poly(slope)}"/><path class="f1" d="${poly(gable)}"/><path class="hole" d="${poly(glass)}"/><path class="ln sap" d="${mullions.join("")}"/><path class="ed" d="${poly(slope)}${poly(gable)}${poly(glass)}"/></g>`);
    }
    // the sign over the door: a plate with the nervure leaf and the name
    out.push(box({ x: B.x + 3, y: fy, w: 30, d: 2 }, H - 7, 6.5, "m-sap"));
    const m = k.sideMatrix([B.x + 6.5, fy + 2], H - 1.3, P, "left");
    out.push(`<g transform="${m}"><g transform="scale(.039)"><path fill="#2a9d8f" d="${NERVURE_LEAF}"/><path fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" d="${NERVURE_LINE}"/></g></g>`);
    out.push(faceText("y", fy + 2, B.x + 12, H - 5.2, plate, { size: 4.4, cls: "h sap", anchor: "start" }));
    // an easel on the pavement with the npm counter
    const [ex, ey] = [B.x + 50, fy + 14];
    out.push(line(seg([ex, ey + 3, 0], [ex + 2, ey, 17]) + seg([ex + 16, ey + 3, 0], [ex + 14, ey, 17]) + seg([ex + 8, ey - 4, 0], [ex + 8, ey - 1, 13])));
    out.push(box({ x: ex, y: ey, w: 16, d: 1.2 }, 5, 13, "m-pol"));
    out.push(faceText("y", ey + 1.2, ex + 8, 14, "NPM", { size: 3.6, cls: "mono pol" }));
    out.push(faceText("y", ey + 1.2, ex + 8, 7, String(lot.downloads ?? 0), { size: 6, cls: "h ink" }));
    return { door: B.x + 12, front: fy, top: at([B.x + 40, B.y + 30, H + T]) };
  }
  // ---------------------------------------------------------------- apartments (open source)
  function apartments(x0, plate, lot) {
    const B = { x: x0, y: -42, w: 60, d: 44 };
    const fy = B.y + B.d;
    const fx = B.x + B.w;
    const rows = towerRows(lot.projects || [], B.w, B.d);
    const G = 14; // ground floor
    const H = G + rows.length * FLOOR + 4;
    const face = [];
    // ground floor: the entrance, a canopy, the name plate
    face.push(`<path class="ln" d="${rectY(fy, B.x + 22, 0, 16, 11)}${seg([B.x + 30, fy, 0], [B.x + 30, fy, 11])}"/>`);
    face.push(line(seg([B.x, fy, G], [fx, fy, G]) + seg([fx, B.y, G], [fx, fy, G])));
    // the windows, gathered by state: one path each, on both faces
    const panes = { merged: [], open: [], closed: [] };
    const frames = [];
    let z = G + 1.5;
    const logos = [];
    const floors = [];
    rows.forEach((r) => {
      if (r.first) {
        // the plaque sits in the middle of the floors the project takes
        const h = Math.min(5, r.span * FLOOR - 2);
        logos.push({ key: r.logo, z: z - 1.5 + (r.span * FLOOR) / 2 + h / 2, h });
        floors.push(z - 1.5);
      }
      r.front.forEach((st, c) => {
        const u = B.x + 10 + c * 6;
        const pts = [[u, fy, z], [u + 4, fy, z], [u + 4, fy, z + 4.6], [u, fy, z + 4.6]];
        (panes[st] || panes.open).push(poly(pts));
      });
      r.side.forEach((st, c) => {
        const v = fy - 5 - c * 6;
        const pts = [[fx, v, z], [fx, v - 4, z], [fx, v - 4, z + 4.6], [fx, v, z + 4.6]];
        (panes[st] || panes.open).push(poly(pts));
      });
      z += FLOOR;
    });
    // floor bands between two projects
    for (const fz of floors.slice(1)) frames.push(seg([B.x, fy, fz], [fx, fy, fz]) + seg([fx, B.y, fz], [fx, fy, fz]));
    face.push(`<path class="win m" d="${panes.merged.join("")}"/><path class="win o" d="${panes.open.join("")}"/><path class="win c" d="${panes.closed.join("")}"/>`);
    face.push(line(frames.join(""), "mu"));
    out.push(box(B, 0, H, "", face.join("")));
    // the logo of each project on a plaque at the start of its floor
    for (const l of logos) {
      out.push(box({ x: B.x + 2, y: fy, w: 6.4, d: 0.8 }, l.z - l.h - 0.7, l.h + 1.4, ""));
      out.push(logoOn("y", fy + 0.8, B.x + 5.2, l.z, l.h, l.key));
    }
    out.push(box({ x: B.x + 18, y: fy, w: 24, d: 6 }, 11.5, 1.4, "m-sap"));
    // roof: parapet, a water tank on legs and an antenna
    out.push(box({ x: B.x - 1, y: B.y - 1, w: B.w + 2, d: B.d + 2 }, H, 2.5, "m-leaf"));
    for (const [x, y] of [[B.x + 12, B.y + 10], [B.x + 22, B.y + 10], [B.x + 12, B.y + 20], [B.x + 22, B.y + 20]]) out.push(box({ x: x - 1, y: y - 1, w: 2, d: 2 }, H + 2.5, 6));
    out.push(cyl(B.x + 17, B.y + 15, 7, H + 8.5, 9, "m-s"));
    out.push(cyl(B.x + 48, B.y + 30, 0.6, H + 2.5, 16));
    out.push(dot([B.x + 48, B.y + 30, H + 18.5], 1.4, "dot ber"));
    return { door: B.x + 30, front: fy, top: at([B.x + 40, B.y + 34, H + 2.5]) };
  }
  // ---------------------------------------------------------------- garden (the stack)
  function garden(x0, plate, lot) {
    const G = { x: x0, y: -44, w: 108, d: 86 };
    const groups = (lot.groups || []).filter((g) => g.items.length);
    // a low hedge on the back and the right, a gate post on the street
    out.push(box({ x: G.x, y: G.y, w: G.w, d: 4 }, 0, 5, "m-sap"));
    out.push(box({ x: G.x + G.w - 4, y: G.y + 4, w: 4, d: G.d - 4 }, 0, 5, "m-sap"));
    const pitch = 7.2;
    const rowD = (G.d - 10) / Math.max(1, groups.length);
    let top = null;
    groups.forEach((g, gi) => {
      const y = G.y + 8 + gi * rowD;
      const bed = { x: G.x + 6, y, w: Math.max(20, g.items.length * pitch + 6), d: Math.min(11, rowD - 4) };
      const mat = g.tone ? `m-${g.tone}` : "m-leaf";
      out.push(box(bed, 0, 3.2, "m-s", `<path class="hole" d="${poly([[bed.x + 1.2, bed.y + 1.2, 3.2], [bed.x + bed.w - 1.2, bed.y + 1.2, 3.2], [bed.x + bed.w - 1.2, bed.y + bed.d - 1.2, 3.2], [bed.x + 1.2, bed.y + bed.d - 1.2, 3.2]])}"/>`));
      g.items.forEach(([name], j) => {
        const px = bed.x + 6 + j * pitch;
        const py = bed.y + bed.d / 2;
        if (name === lot.lit) {
          // the one used every day: a small tree with a glow
          const [gx, gy] = at([px, py, 15]);
          out.push(`<circle class="glow" cx="${fix(gx)}" cy="${fix(gy)}" r="9"/>`);
          out.push(cyl(px, py, 0.8, 3.2, 8, "", "", 8));
          out.push(ball([px, py, 14], 5.2, mat));
          out.push(dot([px + 1.5, py, 16], 1.2, "dot pol lamp"));
          top ||= at([px, py, 19]);
        } else {
          // plants vary a little in size, the same way on every run
          const r = 2.3 + (((j * 7 + gi * 3) % 5) / 4) * 0.9;
          out.push(line(seg([px, py, 3.2], [px, py, 3.2 + r])));
          out.push(ball([px, py, 3.2 + r + 1.6], r, mat));
        }
      });
      // the bed's sign: a plate on a stake with the logo of its first plant
      const sx = bed.x + bed.w + 2;
      const sy = bed.y + bed.d - 1;
      out.push(cyl(sx + 4, sy, 0.45, 0, 6, "", "", 6));
      out.push(box({ x: sx, y: sy, w: 8, d: 0.8 }, 6, 7.4, mat));
      out.push(logoOn("y", sy + 0.8, sx + 4, 12.6, 5.6, g.items[0][1]));
    });
    // a bench by the hedge
    out.push(box({ x: G.x + G.w - 14, y: G.y + 14, w: 6, d: 22 }, 4, 1.2));
    for (const y of [G.y + 15, G.y + 33]) out.push(box({ x: G.x + G.w - 13, y, w: 4, d: 2 }, 0, 4));
    // the name on a low stone at the gate
    out.push(box({ x: G.x + 8, y: G.y + G.d - 4, w: 30, d: 3 }, 0, 5.5, "m-s"));
    out.push(faceText("y", G.y + G.d - 1, G.x + 23, 1.6, plate, { size: 3.6, cls: "mono sap" }));
    return { door: G.x + 4, front: G.y + G.d - 8, top: top || at([G.x + 40, G.y + 40, 10]) };
  }

  // the lots left to right, then dashed paths between their doors along the street
  const draw = { restaurant, agency, workshop, studio, apartments, garden };
  const starts = widths.map((_, i) => BASE.x + 6 + widths.slice(0, i).reduce((a, b) => a + b, 0));
  const buildings = lots.map((lot, i) => (draw[lot.kind] || workshop)(starts[i] + 10 + (lot.kind === "agency" ? 12 : 0), String(lot.plate ?? ""), lot));
  // a tree in each gap between two buildings, on the street side: a kerb ring, the trunk, a round crown
  for (let i = 1; i < buildings.length; i++) {
    if (kinds[i] === "garden") continue;
    const tx = starts[i] + 4;
    out.push(cyl(tx, 24, 3.2, 0, 1.6, "m-s", "", 12));
    out.push(cyl(tx, 24, 1, 1.6, 9, "", "", 10));
    out.push(ball([tx, 24, 16], 7));
  }
  const paths = [];
  buildings.forEach((b, i) => {
    if (!i) return;
    const a = buildings[i - 1];
    paths.push(path([[a.door, a.front + 2, 0], [a.door, 36, 0], [b.door, 36, 0], [b.door, b.front + 2, 0]], TONE[kinds[i]] === "leaf" ? "mu" : TONE[kinds[i]] || "sap"));
  });
  // the paths lie on the plate: draw them right after it
  out.splice(GROUND, 0, ...paths);

  const css = `.ball{fill:var(--s1);stroke:var(--l);stroke-width:1.2;vector-effect:non-scaling-stroke}.win.m{fill:var(--sap)}.win.o{fill:var(--pol)}.win.c{fill:var(--ber);opacity:.7}.glow{fill:var(--pol);opacity:.25}`;
  const points = buildings.map((b) => b.top);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><style>${css}</style>${defs.size ? `<defs>${[...defs.values()].join("")}</defs>` : ""}${out.join("")}</svg>`, width, height, points };
}

// The rows of windows of the apartment building: each project starts a floor (its logo plaque
// takes the first window of the front), its pull requests fill the front then the side, oldest
// first, as many rows as they need.
export function towerRows(projects, w = 60, d = 44) {
  const front = Math.floor((w - 12) / 6);
  const side = Math.floor((d - 6) / 6);
  const rows = [];
  for (const p of projects) {
    const prs = p.prs || [];
    const per = front + side;
    const span = Math.max(1, Math.ceil(prs.length / per));
    for (let r = 0; r < span; r++) {
      const chunk = prs.slice(r * per, (r + 1) * per);
      rows.push({ first: r === 0, span, logo: p.logo, front: chunk.slice(0, front), side: chunk.slice(front) });
    }
  }
  return rows;
}
