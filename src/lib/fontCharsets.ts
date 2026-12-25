/**
 * Letter sets for reader font packs.
 *
 * Latin, Greek, Cyrillic, Georgian and Armenian are always included; it is the same list the
 * e-reader uses when it makes a pack by itself (kDefaultIntervals in reader_font_pack.cc).
 * Other languages are opt-in, because every extra letter costs memory on the device at every size.
 */

export interface CodepointRange {
  first: number;
  last: number;
}

/** Always included, identical to the device's kDefaultIntervals. Sorted, no overlaps. */
export const BASE_RANGES: readonly CodepointRange[] = [
  { first: 0x0020, last: 0x007e }, // ASCII
  { first: 0x00a0, last: 0x024f }, // Latin-1 + Extended A/B
  { first: 0x0250, last: 0x02af }, // Phonetic signs (IPA)
  { first: 0x02b0, last: 0x02ff }, // Spacing modifier letters
  { first: 0x0370, last: 0x03ff }, // Greek
  { first: 0x0400, last: 0x052f }, // Cyrillic
  { first: 0x0530, last: 0x058f }, // Armenian
  { first: 0x10a0, last: 0x10ff }, // Georgian
  { first: 0x1c90, last: 0x1cbf }, // Georgian capitals
  { first: 0x1e00, last: 0x1eff }, // Latin with more accents, Vietnamese
  { first: 0x2000, last: 0x209f }, // General punctuation, super/subscripts
  { first: 0x20a0, last: 0x20cf }, // Currency (€ ₫)
  { first: 0x2100, last: 0x218f }, // Letterlike symbols, Roman numerals, fractions
  { first: 0x2190, last: 0x22ff }, // Arrows, math operators
  { first: 0x25a0, last: 0x25ff }, // Geometric shapes
  { first: 0x2605, last: 0x2606 }, // Stars
  { first: 0x2713, last: 0x2718 }, // Check marks and crosses
  { first: 0x3000, last: 0x3002 }, // Ideographic space and punctuation
  { first: 0xfb00, last: 0xfb06 }, // Joined letters (fi, fl)
];

const CJK_PUNCTUATION: CodepointRange[] = [
  { first: 0x3000, last: 0x303f }, // CJK symbols and punctuation
  { first: 0xff00, last: 0xffef }, // Fullwidth / halfwidth forms
];

/** A legacy-encoding block whose characters are found by decoding every byte pair in it. */
interface EncodedBlock {
  encoding: string;
  /** Lead bytes (inclusive) and trail bytes (inclusive). */
  lead: [number, number];
  trail: [number, number];
  /** Optional last valid pair of the last row (rows stop early). */
  lastPair?: number;
}

export interface LanguageSet {
  id: string;
  label: string;
  /** Short note shown under the label. */
  note: string;
  ranges?: CodepointRange[];
  encoded?: EncodedBlock[];
}

export const LANGUAGE_SETS: readonly LanguageSet[] = [
  {
    id: 'symbols',
    label: 'More symbols',
    note: 'Box drawing, blocks, dingbats, misc symbols',
    ranges: [
      { first: 0x2300, last: 0x23ff },
      { first: 0x2460, last: 0x24ff },
      { first: 0x2500, last: 0x259f },
      { first: 0x2600, last: 0x27bf },
    ],
  },
  {
    id: 'kana',
    label: 'Japanese kana',
    note: 'Hiragana, katakana, CJK punctuation',
    ranges: [
      ...CJK_PUNCTUATION,
      { first: 0x3040, last: 0x309f },
      { first: 0x30a0, last: 0x30ff },
      { first: 0x31f0, last: 0x31ff },
    ],
  },
  {
    id: 'kanji1',
    label: 'Japanese kanji — common',
    note: 'JIS level 1 (2,965 kanji)',
    ranges: CJK_PUNCTUATION,
    // EUC-JP rows 16–47 (0xB0–0xCF); row 47 ends at 0xCFD3.
    encoded: [{ encoding: 'euc-jp', lead: [0xb0, 0xcf], trail: [0xa1, 0xfe], lastPair: 0xcfd3 }],
  },
  {
    id: 'kanji2',
    label: 'Japanese kanji — more',
    note: 'JIS level 2 (3,390 rarer kanji)',
    ranges: CJK_PUNCTUATION,
    // EUC-JP rows 48–84 (0xD0–0xF4); row 84 ends at 0xF4A6.
    encoded: [{ encoding: 'euc-jp', lead: [0xd0, 0xf4], trail: [0xa1, 0xfe], lastPair: 0xf4a6 }],
  },
  {
    id: 'hanzi1',
    label: 'Chinese (Simplified) — common',
    note: 'GB2312 level 1 (3,755 characters)',
    ranges: CJK_PUNCTUATION,
    // GB2312 rows 16–55 (0xB0–0xD7); row 55 ends at 0xD7F9.
    encoded: [{ encoding: 'gbk', lead: [0xb0, 0xd7], trail: [0xa1, 0xfe], lastPair: 0xd7f9 }],
  },
  {
    id: 'hanzi2',
    label: 'Chinese (Simplified) — more',
    note: 'GB2312 level 2 (3,008 rarer characters)',
    ranges: CJK_PUNCTUATION,
    encoded: [{ encoding: 'gbk', lead: [0xd8, 0xf7], trail: [0xa1, 0xfe] }],
  },
  {
    id: 'big5',
    label: 'Chinese (Traditional) — common',
    note: 'Big5 level 1 (5,401 characters)',
    ranges: CJK_PUNCTUATION,
    // Big5 frequent characters: 0xA440–0xC67E, trail bytes 0x40–0x7E and 0xA1–0xFE.
    encoded: [
      { encoding: 'big5', lead: [0xa4, 0xc6], trail: [0x40, 0x7e], lastPair: 0xc67e },
      { encoding: 'big5', lead: [0xa4, 0xc5], trail: [0xa1, 0xfe] },
    ],
  },
  {
    id: 'hangul',
    label: 'Korean',
    note: 'KS X 1001 Hangul (2,350 syllables) + jamo',
    ranges: [...CJK_PUNCTUATION, { first: 0x3130, last: 0x318f }],
    encoded: [{ encoding: 'euc-kr', lead: [0xb0, 0xc8], trail: [0xa1, 0xfe] }],
  },
];

/** Characters of a legacy-encoding block, decoded with the browser's TextDecoder. */
export function decodeEncodedBlock(block: EncodedBlock): number[] {
  const bytes: number[] = [];
  for (let lead = block.lead[0]; lead <= block.lead[1]; lead++) {
    for (let trail = block.trail[0]; trail <= block.trail[1]; trail++) {
      if (block.lastPair !== undefined && ((lead << 8) | trail) > block.lastPair) continue;
      bytes.push(lead, trail);
    }
  }
  const text = new TextDecoder(block.encoding).decode(new Uint8Array(bytes));
  const out: number[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    // U+FFFD: unassigned pair; below U+0080: a decoder that split a pair into ASCII.
    if (cp !== 0xfffd && cp >= 0x80) out.push(cp);
  }
  return out;
}

/** Sorted, merged ranges (overlapping and touching ranges joined). */
export function mergeRanges(ranges: readonly CodepointRange[]): CodepointRange[] {
  const sorted = ranges
    .filter((r) => r.last >= r.first)
    .map((r) => ({ first: r.first, last: r.last }))
    .sort((a, b) => a.first - b.first);
  const out: CodepointRange[] = [];
  for (const r of sorted) {
    const prev = out[out.length - 1];
    if (prev && r.first <= prev.last + 1) {
      prev.last = Math.max(prev.last, r.last);
    } else {
      out.push(r);
    }
  }
  return out;
}

export interface ParsedRanges {
  ranges: CodepointRange[];
  errors: string[];
}

const MAX_CODEPOINT = 0x10ffff;

function parseCodepoint(token: string): number | null {
  const t = token.trim().replace(/^(u\+|0x|\\u)/i, '');
  if (!/^[0-9a-f]{1,6}$/i.test(t)) return null;
  const value = parseInt(t, 16);
  return value <= MAX_CODEPOINT ? value : null;
}

/**
 * Reads custom ranges such as "U+0400-04FF, U+20AC, 0x3040..0x309F".
 * Numbers are hexadecimal; separators are commas, semicolons, spaces or new lines.
 */
export function parseCustomRanges(text: string): ParsedRanges {
  const ranges: CodepointRange[] = [];
  const errors: string[] = [];
  const tokens = text.split(/[\s,;]+/).filter(Boolean);
  for (const token of tokens) {
    const parts = token.split(/-|–|\.\./);
    if (parts.length === 1) {
      const cp = parseCodepoint(parts[0]);
      if (cp === null) errors.push(token);
      else ranges.push({ first: cp, last: cp });
    } else if (parts.length === 2) {
      const first = parseCodepoint(parts[0]);
      const last = parseCodepoint(parts[1]);
      if (first === null || last === null || last < first) errors.push(token);
      else ranges.push({ first, last });
    } else {
      errors.push(token);
    }
  }
  return { ranges, errors };
}

/**
 * Every code point wanted: the base set, chosen languages, custom ranges. Sorted, unique.
 * Unknown language ids are ignored.
 */
export function collectCodepoints(
  languageIds: readonly string[],
  custom: readonly CodepointRange[]
): number[] {
  const ranges: CodepointRange[] = [...BASE_RANGES, ...custom];
  const singles = new Set<number>();
  for (const id of languageIds) {
    const set = LANGUAGE_SETS.find((s) => s.id === id);
    if (!set) continue;
    if (set.ranges) ranges.push(...set.ranges);
    for (const block of set.encoded ?? []) {
      for (const cp of decodeEncodedBlock(block)) singles.add(cp);
    }
  }
  const merged = mergeRanges(ranges);
  const out: number[] = [];
  for (const r of merged) {
    for (let cp = r.first; cp <= r.last; cp++) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue; // surrogates are not characters
      out.push(cp);
      singles.delete(cp);
    }
  }
  for (const cp of singles) out.push(cp);
  return out.sort((a, b) => a - b);
}
