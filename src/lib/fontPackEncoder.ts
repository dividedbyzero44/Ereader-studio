/**
 * SkelFih reader font pack (.sfont) encoder.
 *
 * A pack holds a font already drawn at the reader's sizes, at 16 gray levels, so the
 * e-reader shows pages without running a font engine. The layout must match
 * metalio-os/main/ui/common/drawing/font/reader_font_pack.cc exactly. All numbers are
 * little-endian.
 *
 *   Header (64 bytes)
 *     char[8]  magic "SKFONTPK"
 *     u16      version (1)
 *     u16      bits per pixel (4)
 *     u16      size count
 *     u16      header bytes (64): where the size table starts
 *     u32      source bytes   } only used by packs the device makes for itself;
 *     u32      source mtime   } 0 in packs made here
 *     u32      charset hash   }
 *     char[36] name (NUL-terminated UTF-8)
 *   Size table (20 bytes per size)
 *     u16 px, u16 line height, i16 base line, i16 underline position,
 *     u32 glyph count, u32 offset of the size block, u32 length of the size block
 *   Size block
 *     glyph records (16 bytes each, sorted by code point, no repeats):
 *       u32 code point, u16 advance, u8 box width, u8 box height,
 *       i16 x offset, i16 y offset (bottom of the box above the base line), u32 bitmap offset
 *     bitmaps: rows of ceil(width / 2) bytes, left pixel in the high nibble, 0 = blank, 15 = ink
 */

export const SFONT_MAGIC = 'SKFONTPK';
export const SFONT_VERSION = 1;
export const SFONT_BPP = 4;
export const SFONT_HEADER_BYTES = 64;
export const SFONT_SIZE_ENTRY_BYTES = 20;
export const SFONT_GLYPH_RECORD_BYTES = 16;
export const SFONT_NAME_BYTES = 36;
export const SFONT_EXTENSION = '.sfont';
/** Limits the device checks when it opens a pack. */
export const SFONT_MAX_SIZES = 32;
export const SFONT_MAX_GLYPHS = 200000;
export const SFONT_MAX_BOX = 255;
export const SFONT_MIN_PX = 6;
export const SFONT_MAX_PX = 255;
/** Underline position the device uses for fonts it draws itself. */
export const SFONT_UNDERLINE_POSITION = -2;

/** One letter at one size; bitmap holds box_w x box_h coverage values 0..255, row by row. */
export interface PackGlyph {
  codepoint: number;
  advance: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  coverage: Uint8Array;
}

export interface PackSize {
  px: number;
  lineHeight: number;
  baseLine: number;
  underlinePosition: number;
  glyphs: PackGlyph[];
}

export function rowBytes4(width: number): number {
  return (width + 1) >> 1;
}

/** 0..255 coverage to a 0..15 level, rounded the same way as the device. */
export function quantize4(value: number): number {
  return Math.trunc((value * 15 + 127) / 255);
}

/** Packs a coverage bitmap into 4-bit rows (high nibble first). */
export function pack4bpp(coverage: Uint8Array, width: number, height: number): Uint8Array {
  const stride = rowBytes4(width);
  const out = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const level = quantize4(coverage[y * width + x]);
      out[y * stride + (x >> 1)] |= x & 1 ? level : level << 4;
    }
  }
  return out;
}

/** Size of one size block in bytes (records + bitmaps). */
export function sizeBlockBytes(glyphs: readonly PackGlyph[]): number {
  let bytes = glyphs.length * SFONT_GLYPH_RECORD_BYTES;
  for (const g of glyphs) bytes += rowBytes4(g.width) * g.height;
  return bytes;
}

function checkSize(size: PackSize): void {
  if (!Number.isInteger(size.px) || size.px < SFONT_MIN_PX || size.px > SFONT_MAX_PX) {
    throw new Error(`Size ${size.px} px is outside ${SFONT_MIN_PX}..${SFONT_MAX_PX}`);
  }
  if (size.lineHeight <= 0 || size.lineHeight > 1024) {
    throw new Error(`${size.px} px: line height ${size.lineHeight} is not usable`);
  }
  if (size.glyphs.length === 0) throw new Error(`${size.px} px: no letters`);
  if (size.glyphs.length > SFONT_MAX_GLYPHS) {
    throw new Error(`${size.px} px: more than ${SFONT_MAX_GLYPHS} letters`);
  }
  let previous = -1;
  for (const g of size.glyphs) {
    if (g.codepoint <= previous) {
      throw new Error(`${size.px} px: letters must be sorted with no repeats (U+${g.codepoint.toString(16)})`);
    }
    previous = g.codepoint;
    if (g.width < 0 || g.height < 0 || g.width > SFONT_MAX_BOX || g.height > SFONT_MAX_BOX) {
      throw new Error(`${size.px} px: U+${g.codepoint.toString(16)} box is too large`);
    }
    if (g.coverage.length < g.width * g.height) {
      throw new Error(`${size.px} px: U+${g.codepoint.toString(16)} bitmap is short`);
    }
    if (g.advance < 0 || g.advance > 0xffff) {
      throw new Error(`${size.px} px: U+${g.codepoint.toString(16)} advance is out of range`);
    }
  }
}

/** One size already packed: its size-table values and its block (records + bitmaps). */
export interface EncodedPackSize {
  px: number;
  lineHeight: number;
  baseLine: number;
  underlinePosition: number;
  glyphCount: number;
  block: Uint8Array<ArrayBuffer>;
}

/** Packs one size into its block. The 8-bit coverage can be dropped afterwards. */
export function encodePackSize(size: PackSize): EncodedPackSize {
  checkSize(size);
  const block = new Uint8Array(sizeBlockBytes(size.glyphs));
  const view = new DataView(block.buffer);
  let record = 0;
  const bitmapBase = size.glyphs.length * SFONT_GLYPH_RECORD_BYTES;
  let bitmapOffset = 0;
  for (const g of size.glyphs) {
    view.setUint32(record, g.codepoint, true);
    view.setUint16(record + 4, g.advance, true);
    block[record + 6] = g.width;
    block[record + 7] = g.height;
    view.setInt16(record + 8, g.offsetX, true);
    view.setInt16(record + 10, g.offsetY, true);
    view.setUint32(record + 12, bitmapOffset, true);
    record += SFONT_GLYPH_RECORD_BYTES;
    if (g.width > 0 && g.height > 0) {
      const packed = pack4bpp(g.coverage, g.width, g.height);
      block.set(packed, bitmapBase + bitmapOffset);
      bitmapOffset += packed.length;
    }
  }
  return {
    px: size.px,
    lineHeight: size.lineHeight,
    baseLine: size.baseLine,
    underlinePosition: size.underlinePosition,
    glyphCount: size.glyphs.length,
    block,
  };
}

/** Joins packed sizes into a complete .sfont file, in ascending px order. */
export function assembleFontPack(sizes: readonly EncodedPackSize[], name: string): Blob {
  const { head, ordered } = buildHeader(sizes, name);
  return new Blob([head, ...ordered.map((s) => s.block)], { type: 'application/octet-stream' });
}

/** Builds a complete .sfont file in memory (tests and small packs). */
export function encodeFontPack(sizes: readonly PackSize[], name: string): Uint8Array {
  const { head, ordered, total } = buildHeader(sizes.map(encodePackSize), name);
  const out = new Uint8Array(total);
  out.set(head, 0);
  let offset = head.length;
  for (const s of ordered) {
    out.set(s.block, offset);
    offset += s.block.length;
  }
  return out;
}

/** Header + size table for packed sizes (sorted by px; blocks follow in that order). */
function buildHeader(
  sizes: readonly EncodedPackSize[],
  name: string
): { head: Uint8Array<ArrayBuffer>; ordered: EncodedPackSize[]; total: number } {
  if (sizes.length === 0) throw new Error('A font pack needs at least one size');
  if (sizes.length > SFONT_MAX_SIZES) throw new Error(`At most ${SFONT_MAX_SIZES} sizes`);
  const ordered = [...sizes].sort((a, b) => a.px - b.px);
  for (let i = 1; i < ordered.length; i++) {
    if (ordered[i].px === ordered[i - 1].px) throw new Error(`Size ${ordered[i].px} px is listed twice`);
  }
  const tableEnd = SFONT_HEADER_BYTES + ordered.length * SFONT_SIZE_ENTRY_BYTES;
  const total = ordered.reduce((sum, s) => sum + s.block.length, tableEnd);
  if (total > 0x7fffffff) throw new Error('Font pack is too large');
  const head = new Uint8Array(tableEnd);
  const view = new DataView(head.buffer);
  for (let i = 0; i < SFONT_MAGIC.length; i++) head[i] = SFONT_MAGIC.charCodeAt(i);
  view.setUint16(8, SFONT_VERSION, true);
  view.setUint16(10, SFONT_BPP, true);
  view.setUint16(12, ordered.length, true);
  view.setUint16(14, SFONT_HEADER_BYTES, true);
  // 16..27: source bytes / mtime / charset hash stay 0 (the device only uses them for its own packs)
  head.set(encodeName(name), 28);
  let offset = tableEnd;
  ordered.forEach((size, i) => {
    const entry = SFONT_HEADER_BYTES + i * SFONT_SIZE_ENTRY_BYTES;
    view.setUint16(entry, size.px, true);
    view.setUint16(entry + 2, size.lineHeight, true);
    view.setInt16(entry + 4, size.baseLine, true);
    view.setInt16(entry + 6, size.underlinePosition, true);
    view.setUint32(entry + 8, size.glyphCount, true);
    view.setUint32(entry + 12, offset, true);
    view.setUint32(entry + 16, size.block.length, true);
    offset += size.block.length;
  });
  return { head, ordered, total };
}

/** UTF-8 name cut on a character boundary so it fits with its terminating NUL. */
function encodeName(name: string): Uint8Array {
  const bytes = new TextEncoder().encode(name);
  let end = Math.min(bytes.length, SFONT_NAME_BYTES - 1);
  while (end > 0 && end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
  return bytes.slice(0, end);
}

export interface ParsedPackSize {
  px: number;
  lineHeight: number;
  baseLine: number;
  underlinePosition: number;
  glyphCount: number;
  offset: number;
  length: number;
}

export interface ParsedPackGlyph {
  codepoint: number;
  advance: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  bitmapOffset: number;
}

/** Reads a pack back, checking it the way the device does. Used by tests and the summary view. */
export function parseFontPack(data: Uint8Array): {
  name: string;
  sizes: ParsedPackSize[];
  glyphs(size: ParsedPackSize): ParsedPackGlyph[];
  levels(size: ParsedPackSize, glyph: ParsedPackGlyph): Uint8Array;
} {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (data.length < SFONT_HEADER_BYTES) throw new Error('Not a font pack');
  const magic = String.fromCharCode(...data.subarray(0, 8));
  if (magic !== SFONT_MAGIC) throw new Error('Not a font pack');
  const version = view.getUint16(8, true);
  const bpp = view.getUint16(10, true);
  const count = view.getUint16(12, true);
  const headerBytes = view.getUint16(14, true);
  if (version !== SFONT_VERSION || bpp !== SFONT_BPP || count === 0 || count > SFONT_MAX_SIZES ||
      headerBytes < SFONT_HEADER_BYTES || headerBytes > 4096) {
    throw new Error('Unsupported font pack');
  }
  const nameBytes = data.subarray(28, 28 + SFONT_NAME_BYTES);
  const nul = nameBytes.indexOf(0);
  const name = new TextDecoder().decode(nul >= 0 ? nameBytes.subarray(0, nul) : nameBytes);
  const sizes: ParsedPackSize[] = [];
  for (let i = 0; i < count; i++) {
    const e = headerBytes + i * SFONT_SIZE_ENTRY_BYTES;
    const size: ParsedPackSize = {
      px: view.getUint16(e, true),
      lineHeight: view.getUint16(e + 2, true),
      baseLine: view.getInt16(e + 4, true),
      underlinePosition: view.getInt16(e + 6, true),
      glyphCount: view.getUint32(e + 8, true),
      offset: view.getUint32(e + 12, true),
      length: view.getUint32(e + 16, true),
    };
    if (size.length === 0 || size.offset + size.length > data.length) throw new Error(`Size ${size.px} px outside the file`);
    if (size.glyphCount * SFONT_GLYPH_RECORD_BYTES > size.length) throw new Error(`Size ${size.px} px is damaged`);
    sizes.push(size);
  }
  const glyphs = (size: ParsedPackSize): ParsedPackGlyph[] => {
    const out: ParsedPackGlyph[] = [];
    const bitmapBytes = size.length - size.glyphCount * SFONT_GLYPH_RECORD_BYTES;
    for (let i = 0; i < size.glyphCount; i++) {
      const r = size.offset + i * SFONT_GLYPH_RECORD_BYTES;
      const g: ParsedPackGlyph = {
        codepoint: view.getUint32(r, true),
        advance: view.getUint16(r + 4, true),
        width: data[r + 6],
        height: data[r + 7],
        offsetX: view.getInt16(r + 8, true),
        offsetY: view.getInt16(r + 10, true),
        bitmapOffset: view.getUint32(r + 12, true),
      };
      if (i > 0 && out[i - 1].codepoint >= g.codepoint) throw new Error(`Size ${size.px} px: letters out of order`);
      const need = rowBytes4(g.width) * g.height;
      if (need !== 0 && g.bitmapOffset + need > bitmapBytes) throw new Error(`Size ${size.px} px: bitmap outside the pack`);
      out.push(g);
    }
    return out;
  };
  const levels = (size: ParsedPackSize, g: ParsedPackGlyph): Uint8Array => {
    const base = size.offset + size.glyphCount * SFONT_GLYPH_RECORD_BYTES + g.bitmapOffset;
    const stride = rowBytes4(g.width);
    const out = new Uint8Array(g.width * g.height);
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        const byte = data[base + y * stride + (x >> 1)];
        out[y * g.width + x] = x & 1 ? byte & 0x0f : byte >> 4;
      }
    }
    return out;
  };
  return { name, sizes, glyphs, levels };
}
