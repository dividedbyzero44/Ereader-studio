/**
 * Draws a TTF / OTF / WOFF font into reader font pack sizes in the browser.
 * opentype.js reads the outlines; a canvas fills them, and its alpha is the letter's coverage.
 */

import { parse, type Font, type PathCommand } from 'opentype.js';
import { SFONT_MAX_BOX, SFONT_UNDERLINE_POSITION, type PackGlyph, type PackSize } from './fontPackEncoder';
import {
  glyphPixelBox,
  verticalMetrics,
  type FontVerticalSource,
  type GlyphOutlineInfo,
} from './fontPackLayout';

export interface LoadedFont {
  font: Font;
  name: string;
  vertical: FontVerticalSource;
  glyphCount: number;
}

/** Reads a font file; explains the formats opentype.js cannot open. */
export function loadFontFile(buffer: ArrayBuffer, fileName: string): LoadedFont {
  const head = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
  const tag = String.fromCharCode(...head);
  if (tag === 'wOF2') {
    throw new Error('WOFF2 fonts cannot be read here. Use the .ttf or .otf version of the font.');
  }
  if (tag === 'ttcf') {
    throw new Error('Font collections (.ttc / .otc) cannot be read here. Use a single .ttf or .otf font.');
  }
  let font: Font;
  try {
    font = parse(buffer);
  } catch (err) {
    throw new Error(`Could not read this font: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!font.unitsPerEm || !font.tables.cmap) {
    throw new Error('This font has no character map, so its letters cannot be found.');
  }
  const os2 = font.tables.os2 as Record<string, number> | undefined;
  const hhea = font.tables.hhea as Record<string, number> | undefined;
  const headTable = font.tables.head as Record<string, number> | undefined;
  const vertical: FontVerticalSource = {
    unitsPerEm: font.unitsPerEm,
    hheaAscender: hhea?.ascender ?? font.ascender,
    hheaDescender: hhea?.descender ?? font.descender,
    typoAscender: os2?.sTypoAscender,
    typoDescender: os2?.sTypoDescender,
    winAscent: os2?.usWinAscent,
    winDescent: os2?.usWinDescent,
    roundsMetrics: font.outlinesFormat === 'truetype' && ((headTable?.flags ?? 0) & 8) !== 0,
  };
  const names = font.names as unknown as Record<string, Record<string, string> | undefined>;
  const family = names.fullName?.en ?? names.fontFamily?.en ?? '';
  const name = (family || fileName.replace(/\.[^.]+$/, '')).trim() || 'Font';
  return { font, name, vertical, glyphCount: font.numGlyphs };
}

function controlBox(commands: readonly PathCommand[]): GlyphOutlineInfo['box'] {
  let xMin = Infinity;
  let yMin = Infinity;
  let xMax = -Infinity;
  let yMax = -Infinity;
  const add = (x: number, y: number) => {
    if (x < xMin) xMin = x;
    if (x > xMax) xMax = x;
    if (y < yMin) yMin = y;
    if (y > yMax) yMax = y;
  };
  for (const c of commands) {
    if (c.type === 'Z') continue;
    add(c.x, c.y);
    if (c.type === 'Q' || c.type === 'C') add(c.x1, c.y1);
    if (c.type === 'C') add(c.x2, c.y2);
  }
  return xMin <= xMax && yMin <= yMax ? { xMin, yMin, xMax, yMax } : null;
}

const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
}

export interface FontCoverage {
  glyphs: GlyphOutlineInfo[];
  /** Wanted code points the font does not have (the e-reader's built-in font draws those). */
  missing: number;
}

/** Finds which wanted letters the font has, with their outline boxes. */
export async function analyzeCoverage(
  loaded: LoadedFont,
  codepoints: readonly number[],
  signal?: AbortSignal,
  onProgress?: (done: number, total: number) => void
): Promise<FontCoverage> {
  const map = (loaded.font.tables.cmap as { glyphIndexMap?: Record<number, number> }).glyphIndexMap ?? {};
  const glyphs: GlyphOutlineInfo[] = [];
  let missing = 0;
  let last = performance.now();
  for (let i = 0; i < codepoints.length; i++) {
    const cp = codepoints[i];
    const index = map[cp];
    if (!index) {
      missing++;
    } else {
      const glyph = loaded.font.glyphs.get(index);
      glyphs.push({
        codepoint: cp,
        glyphIndex: index,
        advanceUnits: glyph.advanceWidth ?? 0,
        box: controlBox(glyph.path.commands),
      });
    }
    if (performance.now() - last > 12) {
      onProgress?.(i + 1, codepoints.length);
      await yieldToBrowser();
      throwIfAborted(signal);
      last = performance.now();
    }
  }
  onProgress?.(codepoints.length, codepoints.length);
  return { glyphs, missing };
}

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function createContext(size: number): Context2D {
  if (typeof OffscreenCanvas !== 'undefined') {
    const ctx = new OffscreenCanvas(size, size).getContext('2d', { willReadFrequently: true });
    if (ctx) return ctx;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This browser cannot draw on a canvas.');
  return ctx;
}

/** Draws every covered letter at one pixel size. */
export async function renderPackSize(
  loaded: LoadedFont,
  coverage: FontCoverage,
  px: number,
  signal?: AbortSignal,
  onProgress?: (done: number, total: number) => void
): Promise<PackSize> {
  const { font, vertical } = loaded;
  const scale = px / font.unitsPerEm;
  const ctx = createContext(SFONT_MAX_BOX + 1);
  ctx.fillStyle = '#000';
  const glyphs: PackGlyph[] = [];
  let last = performance.now();
  const total = coverage.glyphs.length;
  for (let i = 0; i < total; i++) {
    const info = coverage.glyphs[i];
    const box = glyphPixelBox(info, px, font.unitsPerEm);
    if (box.width > SFONT_MAX_BOX || box.height > SFONT_MAX_BOX) continue; // the device skips these too
    let pixels = new Uint8Array(0);
    if (box.width > 0 && box.height > 0) {
      const path = new Path2D();
      const X = (x: number) => x * scale - box.offsetX;
      const Y = (y: number) => box.top - y * scale;
      for (const c of font.glyphs.get(info.glyphIndex).path.commands) {
        switch (c.type) {
          case 'M':
            path.moveTo(X(c.x), Y(c.y));
            break;
          case 'L':
            path.lineTo(X(c.x), Y(c.y));
            break;
          case 'Q':
            path.quadraticCurveTo(X(c.x1), Y(c.y1), X(c.x), Y(c.y));
            break;
          case 'C':
            path.bezierCurveTo(X(c.x1), Y(c.y1), X(c.x2), Y(c.y2), X(c.x), Y(c.y));
            break;
          case 'Z':
            path.closePath();
            break;
        }
      }
      ctx.clearRect(0, 0, box.width + 1, box.height + 1);
      ctx.fill(path, 'nonzero');
      const rgba = ctx.getImageData(0, 0, box.width, box.height).data;
      pixels = new Uint8Array(box.width * box.height);
      for (let p = 0; p < pixels.length; p++) pixels[p] = rgba[p * 4 + 3];
    }
    glyphs.push({
      codepoint: info.codepoint,
      advance: box.advance,
      width: box.width,
      height: box.height,
      offsetX: box.offsetX,
      offsetY: box.offsetY,
      coverage: pixels,
    });
    if (performance.now() - last > 12) {
      onProgress?.(i + 1, total);
      await yieldToBrowser();
      throwIfAborted(signal);
      last = performance.now();
    }
  }
  onProgress?.(total, total);
  const metrics = verticalMetrics(vertical, px);
  return {
    px,
    lineHeight: metrics.lineHeight,
    baseLine: metrics.baseLine,
    underlinePosition: SFONT_UNDERLINE_POSITION,
    glyphs,
  };
}
