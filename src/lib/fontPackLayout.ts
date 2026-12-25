/**
 * Size math for reader font packs, kept free of the browser so it can be tested.
 *
 * Numbers follow FreeType as the e-reader uses it (FT_Set_Pixel_Sizes(face, 0, px)),
 * so a pack made here lines up like the same font opened on the device:
 *   - scale = px / unitsPerEm, coordinates in 26.6 fixed point
 *   - ascender / descender from hhea (then OS/2 typo, then OS/2 win when hhea is empty);
 *     TrueType fonts with head.flags bit 3 round them, other fonts round outward
 *   - line height = ascender + descender, base line = descender
 *   - advance = unhinted advance width, rounded
 *   - letter box = outline control box rounded outward to whole pixels
 */

import { SFONT_GLYPH_RECORD_BYTES, SFONT_MAX_BOX, rowBytes4 } from './fontPackEncoder';

export const READER_SIZES: readonly number[] = [20, 22, 24, 26, 28, 30, 34, 38, 44];

export interface FontVerticalSource {
  unitsPerEm: number;
  hheaAscender: number;
  hheaDescender: number;
  typoAscender?: number;
  typoDescender?: number;
  winAscent?: number;
  winDescent?: number;
  /** TrueType outlines with head.flags bit 3 (integer ppem): FreeType rounds the metrics. */
  roundsMetrics: boolean;
}

export interface VerticalMetrics {
  lineHeight: number;
  baseLine: number;
  ascender: number;
  descender: number;
}

/** units * scale in 26.6 fixed point (FT_MulFix rounds to nearest). */
function to26_6(units: number, px: number, unitsPerEm: number): number {
  return Math.round((units * px * 64) / unitsPerEm);
}

const floor26 = (v: number) => Math.floor(v / 64);
const ceil26 = (v: number) => Math.ceil(v / 64);
const round26 = (v: number) => Math.floor((v + 32) / 64);

export function verticalMetrics(font: FontVerticalSource, px: number): VerticalMetrics {
  let asc = font.hheaAscender;
  let desc = font.hheaDescender;
  if (asc === 0 && desc === 0) {
    if ((font.typoAscender ?? 0) !== 0 || (font.typoDescender ?? 0) !== 0) {
      asc = font.typoAscender ?? 0;
      desc = font.typoDescender ?? 0;
    } else {
      asc = font.winAscent ?? 0;
      desc = -(font.winDescent ?? 0);
    }
  }
  const a = to26_6(asc, px, font.unitsPerEm);
  const d = to26_6(desc, px, font.unitsPerEm);
  const ascender = font.roundsMetrics ? round26(a) : ceil26(a);
  const descenderRaw = font.roundsMetrics ? round26(d) : floor26(d);
  const descender = Math.max(0, -descenderRaw);
  return {
    ascender,
    descender,
    lineHeight: Math.max(1, ascender + descender),
    baseLine: descender,
  };
}

/** A letter in font units: advance and outline control box (null for blank letters such as space). */
export interface GlyphOutlineInfo {
  codepoint: number;
  glyphIndex: number;
  advanceUnits: number;
  box: { xMin: number; yMin: number; xMax: number; yMax: number } | null;
}

/** A letter at one pixel size. offsetY is the bottom of the box above the base line. */
export interface GlyphPixelBox {
  advance: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  /** Top of the box above the base line (where the outline is drawn from). */
  top: number;
}

export function glyphPixelBox(glyph: GlyphOutlineInfo, px: number, unitsPerEm: number): GlyphPixelBox {
  const advance = Math.min(0xffff, Math.max(0, Math.floor((glyph.advanceUnits * px) / unitsPerEm + 0.5)));
  if (!glyph.box) {
    return { advance, width: 0, height: 0, offsetX: 0, offsetY: 0, top: 0 };
  }
  const x0 = floor26(to26_6(glyph.box.xMin, px, unitsPerEm));
  const x1 = ceil26(to26_6(glyph.box.xMax, px, unitsPerEm));
  const y0 = floor26(to26_6(glyph.box.yMin, px, unitsPerEm));
  const y1 = ceil26(to26_6(glyph.box.yMax, px, unitsPerEm));
  const width = Math.max(0, x1 - x0);
  const height = Math.max(0, y1 - y0);
  if (width === 0 || height === 0) {
    return { advance, width: 0, height: 0, offsetX: 0, offsetY: 0, top: 0 };
  }
  return { advance, width, height, offsetX: x0, offsetY: y0, top: y1 };
}

export interface SizePlan {
  px: number;
  metrics: VerticalMetrics;
  /** Letters that fit (box at most 255 x 255). */
  letters: number;
  /** Letters dropped because their box is larger than 255 px. */
  oversized: number;
  /** Bytes this size takes in the file and in the e-reader's memory. */
  bytes: number;
}

export function planSize(
  glyphs: readonly GlyphOutlineInfo[],
  font: FontVerticalSource,
  px: number
): SizePlan {
  let bytes = 0;
  let letters = 0;
  let oversized = 0;
  for (const g of glyphs) {
    const b = glyphPixelBox(g, px, font.unitsPerEm);
    if (b.width > SFONT_MAX_BOX || b.height > SFONT_MAX_BOX) {
      oversized++;
      continue;
    }
    letters++;
    bytes += SFONT_GLYPH_RECORD_BYTES + rowBytes4(b.width) * b.height;
  }
  return { px, metrics: verticalMetrics(font, px), letters, oversized, bytes };
}

/**
 * Sizes above this are flagged. Measured on the e-reader: 1.7 MB reads as fast as a small font; with 3.6 MB pages
 * turn a little slower and long chapter lists lack letters; 6 MB does not open. Only this place holds the number.
 */
export const LARGE_SIZE_BYTES = 3 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}
