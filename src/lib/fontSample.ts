/** Draws sample text with the pixels of a finished font pack, the way the e-reader does. */

import type { ParsedPackSize, parseFontPack } from './fontPackEncoder';

const SAMPLE_BASE = [
  'The quick brown fox jumps over the lazy dog. 0123456789',
  'Café, naïve, Größe, señor, Łódź — “quotes”, ½, €20.',
];
/** Always included too, but many fonts lack them: a line shows only if the font has all its letters. */
const SAMPLE_IF_COMPLETE = [
  'Tiếng Việt: Đường về quê hương — những ngày ấm áp, “ước mơ” bình yên.',
  'Διαβάζω ένα βιβλίο κάθε βράδυ.',
  'Съешь же ещё этих мягких французских булок.',
  'ყოველ საღამოს წიგნს ვკითხულობ.',
  'Ես ամեն երեկո գիրք եմ կարդում։',
];
const SAMPLE_BY_LANGUAGE: Record<string, string> = {
  symbols: '☀ ☂ ✈ ♫ ┌─┬─┐ ▲ ◆',
  kana: 'ひらがな と カタカナ。「こんにちは」',
  kanji1: '日本語の本を読みます。',
  kanji2: '鴎外の随筆を繙く。',
  hanzi1: '我们一起读书，学习中文。',
  hanzi2: '琵琶与箜篌的旋律。',
  big5: '繁體中文閱讀，書香滿室。',
  hangul: '한국어 책을 읽어요.',
};

const WIDTH = 684;
const MARGIN = 24;

/** The pack's own pixels at 16 gray levels, 1:1 like the e-reader screen. */
export function drawFontSample(
  canvas: HTMLCanvasElement,
  pack: ReturnType<typeof parseFontPack>,
  size: ParsedPackSize,
  languages: readonly string[]
): void {
  const byCp = new Map(pack.glyphs(size).map((g) => [g.codepoint, g]));
  const complete = (sample: string) =>
    Array.from(sample).every((ch) => ch === ' ' || byCp.has(ch.codePointAt(0)!));
  const text = [
    ...SAMPLE_BASE,
    ...SAMPLE_IF_COMPLETE.filter(complete),
    ...languages.map((id) => SAMPLE_BY_LANGUAGE[id]).filter(Boolean),
  ];

  // Lay out words, wrapping at spaces (CJK text has none, so it wraps per letter).
  type Placed = { cp: number; x: number; line: number };
  const placed: Placed[] = [];
  const advanceOf = (cp: number) => byCp.get(cp)?.advance ?? Math.round(size.px / 2);
  const right = WIDTH - MARGIN;
  let line = 0;
  for (const paragraph of text) {
    let x = MARGIN;
    for (const word of paragraph.split(/(?<= )/)) {
      const cps = Array.from(word, (ch) => ch.codePointAt(0)!);
      const wordWidth = cps.reduce((sum, cp) => sum + (cp === 0x20 ? 0 : advanceOf(cp)), 0);
      if (x > MARGIN && x + wordWidth > right) {
        line++;
        x = MARGIN;
      }
      for (const cp of cps) {
        if (x + advanceOf(cp) > right && cp !== 0x20) {
          line++;
          x = MARGIN;
        }
        placed.push({ cp, x, line });
        x += advanceOf(cp);
      }
    }
    line++;
  }

  const height = MARGIN * 2 + line * size.lineHeight;
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = ctx.createImageData(WIDTH, height);
  image.data.fill(255);
  const setGray = (x: number, y: number, gray: number) => {
    if (x < 0 || y < 0 || x >= WIDTH || y >= height) return;
    const o = (y * WIDTH + x) * 4;
    image.data[o] = image.data[o + 1] = image.data[o + 2] = gray;
  };
  for (const p of placed) {
    const baseline = MARGIN + p.line * size.lineHeight + size.lineHeight - size.baseLine;
    const g = byCp.get(p.cp);
    if (!g) {
      if (p.cp === 0x20) continue;
      // Not in the font: shown as a light box.
      const w = Math.round(size.px / 2) - 2;
      const top = baseline - Math.round(size.px * 0.7);
      for (let y = top; y < baseline; y++) {
        setGray(p.x + 1, y, 200);
        setGray(p.x + w, y, 200);
      }
      for (let x = p.x + 1; x <= p.x + w; x++) {
        setGray(x, top, 200);
        setGray(x, baseline - 1, 200);
      }
      continue;
    }
    if (g.width === 0) continue;
    const levels = pack.levels(size, g);
    const left = p.x + g.offsetX;
    const top = baseline - (g.offsetY + g.height);
    for (let y = 0; y < g.height; y++) {
      for (let x = 0; x < g.width; x++) {
        const level = levels[y * g.width + x];
        if (level) setGray(left + x, top + y, 255 - level * 17);
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
