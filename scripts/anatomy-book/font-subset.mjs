// Cuts a TrueType font down to the characters one figure prints, and packs it as WOFF (zlib).
// The glyph ids stay as they are: the glyphs nobody uses are left empty, so cmap, hmtx and the
// kerning keep pointing at the right places. Node built-ins only.
//
// subsetWoff(ttfBuffer, "text the figure prints", { kern }) → Buffer (WOFF 1.0)
//   kern: false drops the kerning (GPOS, GDEF), which does not shrink with the glyphs

import { deflateSync } from "node:zlib";

const DROP = new Set(["GSUB", "DSIG", "STAT", "gasp", "hdmx", "LTSH", "VDMX", "kern"]);

function tablesOf(buf) {
  const count = buf.readUInt16BE(4);
  const tables = {};
  for (let i = 0; i < count; i++) {
    const at = 12 + i * 16;
    const tag = buf.toString("latin1", at, at + 4);
    const offset = buf.readUInt32BE(at + 8);
    tables[tag] = buf.subarray(offset, offset + buf.readUInt32BE(at + 12));
  }
  return tables;
}

// character code → glyph id, from the format 4 (BMP) subtable of cmap
function glyphIds(cmap, codes) {
  const n = cmap.readUInt16BE(2);
  let sub = null;
  for (let i = 0; i < n; i++) {
    const at = 4 + i * 8;
    const offset = cmap.readUInt32BE(at + 4);
    if (cmap.readUInt16BE(offset) === 4) sub = cmap.subarray(offset);
  }
  if (!sub) throw new Error("font-subset: no format 4 cmap");
  const segs = sub.readUInt16BE(6) / 2;
  const end = 14;
  const start = end + segs * 2 + 2;
  const delta = start + segs * 2;
  const range = delta + segs * 2;
  const ids = new Set();
  for (const code of codes) {
    for (let s = 0; s < segs; s++) {
      if (code > sub.readUInt16BE(end + s * 2)) continue;
      if (code < sub.readUInt16BE(start + s * 2)) break;
      const ro = sub.readUInt16BE(range + s * 2);
      let g;
      if (!ro) g = (code + sub.readInt16BE(delta + s * 2)) & 0xffff;
      else {
        const at = range + s * 2 + ro + (code - sub.readUInt16BE(start + s * 2)) * 2;
        g = sub.readUInt16BE(at);
        if (g) g = (g + sub.readInt16BE(delta + s * 2)) & 0xffff;
      }
      if (g) ids.add(g);
      break;
    }
  }
  return ids;
}

function checksum(buf) {
  let sum = 0;
  const padded = Buffer.concat([buf, Buffer.alloc((4 - (buf.length % 4)) % 4)]);
  for (let i = 0; i < padded.length; i += 4) sum = (sum + padded.readUInt32BE(i)) >>> 0;
  return sum;
}

export function subsetWoff(ttf, text, { kern = true } = {}) {
  const t = tablesOf(ttf);
  const numGlyphs = t.maxp.readUInt16BE(4);
  const longLoca = t.head.readInt16BE(50) === 1;
  const loca = (g) => (longLoca ? t.loca.readUInt32BE(g * 4) : t.loca.readUInt16BE(g * 2) * 2);
  const keep = glyphIds(t.cmap, new Set([...text].map((c) => c.codePointAt(0)).filter((c) => c <= 0xffff)));
  // composite glyphs pull in their components
  const todo = [...keep];
  while (todo.length) {
    const g = todo.pop();
    const glyph = t.glyf.subarray(loca(g), loca(g + 1));
    if (glyph.length < 10 || glyph.readInt16BE(0) >= 0) continue;
    let at = 10;
    for (;;) {
      const flags = glyph.readUInt16BE(at);
      const part = glyph.readUInt16BE(at + 2);
      if (!keep.has(part)) keep.add(part), todo.push(part);
      at += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
      if (!(flags & 0x20)) break;
    }
  }
  // glyf with only the kept glyphs, long loca
  const parts = [];
  const offsets = Buffer.alloc((numGlyphs + 1) * 4);
  let size = 0;
  for (let g = 0; g < numGlyphs; g++) {
    offsets.writeUInt32BE(size, g * 4);
    if (!keep.has(g)) continue;
    const glyph = t.glyf.subarray(loca(g), loca(g + 1));
    const pad = Buffer.alloc((4 - (glyph.length % 4)) % 4);
    parts.push(glyph, pad);
    size += glyph.length + pad.length;
  }
  offsets.writeUInt32BE(size, numGlyphs * 4);
  const head = Buffer.from(t.head);
  head.writeInt16BE(1, 50);
  head.writeUInt32BE(0, 8);
  const tables = { ...t, glyf: Buffer.concat(parts), loca: offsets, head };
  if (!kern) delete tables.GPOS;
  if (!tables.GPOS) delete tables.GDEF;
  for (const tag of Object.keys(tables)) if (DROP.has(tag)) delete tables[tag];

  // WOFF 1.0: header, directory sorted by tag, each table deflated when that is smaller
  const tags = Object.keys(tables).sort();
  const dir = Buffer.alloc(tags.length * 20);
  const data = [];
  let offset = 44 + dir.length;
  let sfnt = 12 + tags.length * 16;
  tags.forEach((tag, i) => {
    const raw = tables[tag];
    const packed = deflateSync(raw, { level: 9 });
    const body = packed.length < raw.length ? packed : raw;
    const at = i * 20;
    dir.write(tag, at, "latin1");
    dir.writeUInt32BE(offset, at + 4);
    dir.writeUInt32BE(body.length, at + 8);
    dir.writeUInt32BE(raw.length, at + 12);
    dir.writeUInt32BE(checksum(raw), at + 16);
    const pad = Buffer.alloc((4 - (body.length % 4)) % 4);
    data.push(body, pad);
    offset += body.length + pad.length;
    sfnt += raw.length + ((4 - (raw.length % 4)) % 4);
  });
  const header = Buffer.alloc(44);
  header.write("wOFF", 0, "latin1");
  ttf.copy(header, 4, 0, 4);
  header.writeUInt32BE(offset, 8);
  header.writeUInt16BE(tags.length, 12);
  header.writeUInt32BE(sfnt, 16);
  header.writeUInt16BE(1, 20);
  return Buffer.concat([header, dir, ...data]);
}
