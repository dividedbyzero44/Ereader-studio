import { describe, expect, it } from 'vitest';
import {
  BASE_RANGES,
  LANGUAGE_SETS,
  collectCodepoints,
  decodeEncodedBlock,
  mergeRanges,
  parseCustomRanges,
} from '../fontCharsets';
import {
  SFONT_HEADER_BYTES,
  SFONT_SIZE_ENTRY_BYTES,
  assembleFontPack,
  encodeFontPack,
  encodePackSize,
  pack4bpp,
  parseFontPack,
  quantize4,
  type PackSize,
} from '../fontPackEncoder';
import { glyphPixelBox, planSize, verticalMetrics, type FontVerticalSource } from '../fontPackLayout';

function size(px: number, glyphs: PackSize['glyphs']): PackSize {
  return { px, lineHeight: px + 4, baseLine: 4, underlinePosition: -2, glyphs };
}

const A = {
  codepoint: 0x41,
  advance: 12,
  width: 3,
  height: 2,
  offsetX: 1,
  offsetY: -1,
  coverage: new Uint8Array([0, 128, 255, 17, 34, 255]),
};
const SPACE = { codepoint: 0x20, advance: 6, width: 0, height: 0, offsetX: 0, offsetY: 0, coverage: new Uint8Array(0) };
const VI = {
  codepoint: 0x1ec7, // ệ
  advance: 11,
  width: 2,
  height: 1,
  offsetX: 0,
  offsetY: 3,
  coverage: new Uint8Array([255, 0]),
};

describe('fontPackEncoder', () => {
  it('quantizes like the device ((v*15+127)/255)', () => {
    expect(quantize4(0)).toBe(0);
    expect(quantize4(8)).toBe(0);
    expect(quantize4(9)).toBe(1);
    expect(quantize4(128)).toBe(8);
    expect(quantize4(255)).toBe(15);
  });

  it('packs rows with the left pixel in the high nibble and pads odd widths', () => {
    const packed = pack4bpp(A.coverage, 3, 2);
    // row 0: 0, 8, 15 -> 0x08, 0xF0 ; row 1: 1, 2, 15 -> 0x12, 0xF0
    expect(Array.from(packed)).toEqual([0x08, 0xf0, 0x12, 0xf0]);
  });

  it('writes the header, size table and records the device expects', () => {
    const file = encodeFontPack([size(30, [SPACE, A, VI]), size(20, [SPACE, A])], 'Test Font');
    const view = new DataView(file.buffer);
    expect(String.fromCharCode(...file.subarray(0, 8))).toBe('SKFONTPK');
    expect(view.getUint16(8, true)).toBe(1); // version
    expect(view.getUint16(10, true)).toBe(4); // bpp
    expect(view.getUint16(12, true)).toBe(2); // sizes
    expect(view.getUint16(14, true)).toBe(64); // header bytes
    expect(view.getUint32(16, true)).toBe(0);
    expect(view.getUint32(20, true)).toBe(0);
    expect(view.getUint32(24, true)).toBe(0);

    // Sizes are sorted by px, the first block starts right after the table.
    const e0 = SFONT_HEADER_BYTES;
    const e1 = SFONT_HEADER_BYTES + SFONT_SIZE_ENTRY_BYTES;
    expect(view.getUint16(e0, true)).toBe(20);
    expect(view.getUint16(e1, true)).toBe(30);
    const tableEnd = SFONT_HEADER_BYTES + 2 * SFONT_SIZE_ENTRY_BYTES;
    expect(view.getUint32(e0 + 12, true)).toBe(tableEnd);
    const len20 = 2 * 16 + 4; // two records + A's 4 bitmap bytes
    expect(view.getUint32(e0 + 16, true)).toBe(len20);
    expect(view.getUint32(e1 + 12, true)).toBe(tableEnd + len20);
    expect(view.getUint32(e1 + 16, true)).toBe(3 * 16 + 4 + 1);
    expect(file.length).toBe(tableEnd + len20 + 3 * 16 + 5);
    expect(view.getUint16(e1 + 2, true)).toBe(34); // line height
    expect(view.getInt16(e1 + 4, true)).toBe(4); // base line
    expect(view.getInt16(e1 + 6, true)).toBe(-2); // underline
    expect(view.getUint32(e1 + 8, true)).toBe(3); // glyphs

    const parsed = parseFontPack(file);
    expect(parsed.name).toBe('Test Font');
    const s30 = parsed.sizes[1];
    const glyphs = parsed.glyphs(s30);
    expect(glyphs.map((g) => g.codepoint)).toEqual([0x20, 0x41, 0x1ec7]);
    expect(glyphs[1]).toMatchObject({ advance: 12, width: 3, height: 2, offsetX: 1, offsetY: -1, bitmapOffset: 0 });
    expect(glyphs[2]).toMatchObject({ advance: 11, offsetY: 3, bitmapOffset: 4 });
    expect(Array.from(parsed.levels(s30, glyphs[1]))).toEqual([0, 8, 15, 1, 2, 15]);
    expect(Array.from(parsed.levels(s30, glyphs[2]))).toEqual([15, 0]);
  });

  it('builds the same bytes as a Blob from packed sizes', async () => {
    const sizes = [size(30, [SPACE, A, VI]), size(20, [SPACE, A])];
    const direct = encodeFontPack(sizes, 'Same');
    const blob = assembleFontPack(sizes.map(encodePackSize), 'Same');
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(direct);
  });

  it('cuts long names on a UTF-8 character boundary', () => {
    const file = encodeFontPack([size(20, [A])], 'Phông chữ Tiếng Việt rất là dài dài dài');
    const name = parseFontPack(file).name;
    expect(new TextEncoder().encode(name).length).toBeLessThanOrEqual(35);
    expect(name.startsWith('Phông chữ Tiếng Việt')).toBe(true);
    expect(name).not.toContain('�');
  });

  it('refuses unsorted letters, repeats, oversized boxes and duplicate sizes', () => {
    expect(() => encodeFontPack([size(20, [A, SPACE])], 'x')).toThrow();
    expect(() => encodeFontPack([size(20, [A, A])], 'x')).toThrow();
    expect(() =>
      encodeFontPack([size(20, [{ ...A, width: 256, coverage: new Uint8Array(512) }])], 'x')
    ).toThrow();
    expect(() => encodeFontPack([size(20, [A]), size(20, [A])], 'x')).toThrow();
    expect(() => encodeFontPack([size(20, [])], 'x')).toThrow();
  });
});

describe('fontCharsets', () => {
  it('base set matches the device default exactly', () => {
    // The same list as kDefaultIntervals in reader_font_pack.cc: change both together.
    expect(BASE_RANGES.map((r) => [r.first, r.last])).toEqual([
      [0x0020, 0x007e],
      [0x00a0, 0x024f],
      [0x0250, 0x02af],
      [0x02b0, 0x02ff],
      [0x0370, 0x03ff],
      [0x0400, 0x052f],
      [0x0530, 0x058f],
      [0x10a0, 0x10ff],
      [0x1c90, 0x1cbf],
      [0x1e00, 0x1eff],
      [0x2000, 0x209f],
      [0x20a0, 0x20cf],
      [0x2100, 0x218f],
      [0x2190, 0x22ff],
      [0x25a0, 0x25ff],
      [0x2605, 0x2606],
      [0x2713, 0x2718],
      [0x3000, 0x3002],
      [0xfb00, 0xfb06],
    ]);
  });

  it('base ranges are sorted and do not overlap', () => {
    BASE_RANGES.forEach((r, i) => {
      expect(r.last).toBeGreaterThanOrEqual(r.first);
      if (i > 0) expect(r.first).toBeGreaterThan(BASE_RANGES[i - 1].last);
    });
    const total = BASE_RANGES.reduce((n, r) => n + r.last - r.first + 1, 0);
    expect(collectCodepoints([], []).length).toBe(total);
  });

  it('base set holds Latin, Vietnamese, Greek, Cyrillic, Georgian and Armenian letters', () => {
    const cps = new Set(collectCodepoints([], []));
    const letters =
      'AaŁłßəʃ' + 'ĐđĂăÂâÊêÔôƠơƯưỆệỮữẮắỒồ' + 'ΑαΩωά' + 'АяЁёЇїЄєҐґЎўЉљ' + 'აჰᲐᲰ' + 'ԱաՖֆև։' + '€₫ﬁﬂ';
    for (const ch of letters) {
      expect(cps.has(ch.codePointAt(0)!), ch).toBe(true);
    }
  });

  it('ignores a language id that no longer exists', () => {
    expect(LANGUAGE_SETS.some((s) => s.id === 'cyrillic')).toBe(false);
    expect(collectCodepoints(['cyrillic'], [])).toEqual(collectCodepoints([], []));
  });

  it('decodes the CJK common sets to the right number of characters', () => {
    const count = (id: string) =>
      new Set(
        (LANGUAGE_SETS.find((s) => s.id === id)?.encoded ?? []).flatMap((b) => decodeEncodedBlock(b))
      ).size;
    expect(count('kanji1')).toBe(2965);
    expect(count('kanji2')).toBe(3390);
    expect(count('hanzi1')).toBe(3755);
    expect(count('hanzi2')).toBe(3008);
    expect(count('big5')).toBe(5401);
    expect(count('hangul')).toBe(2350);
  });

  it('common sets hold everyday characters', () => {
    const cps = new Set(collectCodepoints(['hanzi1', 'kanji1', 'kana', 'hangul', 'big5'], []));
    for (const ch of '的一是中国人日本語読ひらがなカタカナ한국어說話') {
      expect(cps.has(ch.codePointAt(0)!)).toBe(true);
    }
  });

  it('reads custom ranges and reports bad entries', () => {
    const parsed = parseCustomRanges('U+0400-04FF, 0x3040..0x309F 20AC; U+1F600 zz U+50-40');
    expect(parsed.ranges).toEqual([
      { first: 0x400, last: 0x4ff },
      { first: 0x3040, last: 0x309f },
      { first: 0x20ac, last: 0x20ac },
      { first: 0x1f600, last: 0x1f600 },
    ]);
    expect(parsed.errors).toEqual(['zz', 'U+50-40']);
  });

  it('merges overlapping and touching ranges, and skips surrogates', () => {
    expect(
      mergeRanges([
        { first: 10, last: 20 },
        { first: 5, last: 9 },
        { first: 15, last: 30 },
        { first: 40, last: 41 },
      ])
    ).toEqual([
      { first: 5, last: 30 },
      { first: 40, last: 41 },
    ]);
    const cps = collectCodepoints([], [{ first: 0xd7ff, last: 0xe000 }]);
    expect(cps).toContain(0xd7ff);
    expect(cps).toContain(0xe000);
    expect(cps).not.toContain(0xd800);
    expect(new Set(cps).size).toBe(cps.length);
  });
});

describe('fontPackLayout', () => {
  const ttf: FontVerticalSource = {
    unitsPerEm: 1000,
    hheaAscender: 1069,
    hheaDescender: -293,
    roundsMetrics: true,
  };

  it('matches FreeType line metrics (rounded for TrueType, outward otherwise)', () => {
    // 30 px: 1069 * 0.03 = 32.07 -> 32 ; 293 * 0.03 = 8.79 -> 9
    expect(verticalMetrics(ttf, 30)).toEqual({ ascender: 32, descender: 9, lineHeight: 41, baseLine: 9 });
    // Outward: ceil(32.07) = 33, ceil(8.79) = 9
    expect(verticalMetrics({ ...ttf, roundsMetrics: false }, 30)).toEqual({
      ascender: 33,
      descender: 9,
      lineHeight: 42,
      baseLine: 9,
    });
    // Empty hhea falls back to OS/2 typo values.
    expect(
      verticalMetrics(
        { unitsPerEm: 2048, hheaAscender: 0, hheaDescender: 0, typoAscender: 1638, typoDescender: -410, roundsMetrics: false },
        20
      ).lineHeight
    ).toBe(16 + 4); // 1638 * 20/2048 = 15.996 -> 16 ; 410 * 20/2048 = 4.004 (26.6: exactly 4) -> 4
  });

  it('rounds letter boxes outward to whole pixels', () => {
    const box = glyphPixelBox(
      { codepoint: 0x41, glyphIndex: 1, advanceUnits: 600, box: { xMin: 10, yMin: -12, xMax: 590, yMax: 700 } },
      20,
      1000
    );
    // x: 0.2 .. 11.8 -> 0 .. 12 ; y: -0.24 .. 14 -> -1 .. 14
    expect(box).toEqual({ advance: 12, width: 12, height: 15, offsetX: 0, offsetY: -1, top: 14 });
    const space = glyphPixelBox({ codepoint: 0x20, glyphIndex: 3, advanceUnits: 250, box: null }, 30, 1000);
    expect(space).toEqual({ advance: 8, width: 0, height: 0, offsetX: 0, offsetY: 0, top: 0 });
  });

  it('plans exact size block bytes and skips oversized letters', () => {
    const glyphs = [
      { codepoint: 0x20, glyphIndex: 3, advanceUnits: 250, box: null },
      { codepoint: 0x41, glyphIndex: 1, advanceUnits: 600, box: { xMin: 10, yMin: -12, xMax: 590, yMax: 700 } },
      { codepoint: 0x42, glyphIndex: 2, advanceUnits: 600, box: { xMin: 0, yMin: 0, xMax: 20000, yMax: 700 } },
    ];
    const plan = planSize(glyphs, ttf, 20);
    expect(plan.letters).toBe(2);
    expect(plan.oversized).toBe(1);
    expect(plan.bytes).toBe(16 + 16 + 6 * 15);
    const encoded = encodePackSize({
      px: 20,
      lineHeight: 28,
      baseLine: 6,
      underlinePosition: -2,
      glyphs: [
        { ...SPACE, advance: 5 },
        { codepoint: 0x41, advance: 12, width: 12, height: 15, offsetX: 0, offsetY: -1, coverage: new Uint8Array(180) },
      ],
    });
    expect(encoded.block.length).toBe(plan.bytes);
  });
});
