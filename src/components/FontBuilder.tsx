import {
  AlertTriangle,
  Check,
  Download,
  Hammer,
  Languages,
  Loader2,
  Lock,
  Ruler,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGUAGE_SETS, collectCodepoints, parseCustomRanges } from '../lib/fontCharsets';
import {
  SFONT_EXTENSION,
  assembleFontPack,
  encodePackSize,
  parseFontPack,
  type EncodedPackSize,
  type ParsedPackSize,
} from '../lib/fontPackEncoder';
import { LARGE_SIZE_BYTES, READER_SIZES, formatBytes, planSize } from '../lib/fontPackLayout';
import {
  analyzeCoverage,
  loadFontFile,
  renderPackSize,
  type FontCoverage,
  type LoadedFont,
} from '../lib/fontRasterizer';

/** Vietnamese letters beyond ASCII; a font missing some of them mixes two typefaces on the page. */
const VIETNAMESE_LETTERS: number[] = (() => {
  const out = Array.from('ĂăÂâĐđÊêÔôƠơƯưÀàÁáÃãÈèÉéÌìÍíÒòÓóÕõÙùÚúÝý', (ch) => ch.codePointAt(0)!);
  for (let cp = 0x1ea0; cp <= 0x1ef9; cp++) out.push(cp);
  return out;
})();

const SAMPLE_BASE = [
  'The quick brown fox jumps over the lazy dog. 0123456789',
  'Tiếng Việt: Đường về quê hương — những ngày ấm áp, “ước mơ” bình yên.',
];
const SAMPLE_BY_LANGUAGE: Record<string, string> = {
  cyrillic: 'Съешь же ещё этих мягких французских булок.',
  symbols: '☀ ☂ ✈ ♫ ┌─┬─┐ ▲ ◆',
  kana: 'ひらがな と カタカナ。「こんにちは」',
  kanji1: '日本語の本を読みます。',
  kanji2: '鴎外の随筆を繙く。',
  hanzi1: '我们一起读书，学习中文。',
  hanzi2: '琵琶与箜篌的旋律。',
  big5: '繁體中文閱讀，書香滿室。',
  hangul: '한국어 책을 읽어요.',
};

/** FAT-safe file name for the pack. */
function packFileName(name: string): string {
  const clean = name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().replace(/^\.+/, '');
  return `${clean || 'Font'}${SFONT_EXTENSION}`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 30));

interface BuildProgress {
  sizeIndex: number;
  done: number;
  total: number;
}

interface BuiltPack {
  bytes: Uint8Array<ArrayBuffer>;
  fileName: string;
  sizes: ParsedPackSize[];
  pack: ReturnType<typeof parseFontPack>;
}

export function FontBuilder() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<LoadedFont | null>(null);
  const [reading, setReading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [packName, setPackName] = useState('');
  const [languages, setLanguages] = useState<string[]>([]);
  const [customText, setCustomText] = useState('');
  const [customApplied, setCustomApplied] = useState('');
  const [coverage, setCoverage] = useState<FontCoverage | null>(null);
  const [analyzing, setAnalyzing] = useState<{ done: number; total: number } | null>(null);
  const [building, setBuilding] = useState<BuildProgress | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [built, setBuilt] = useState<BuiltPack | null>(null);
  const [previewPx, setPreviewPx] = useState(30);
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const buildAbortRef = useRef<AbortController | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // Custom ranges apply a moment after typing stops.
  useEffect(() => {
    const t = setTimeout(() => setCustomApplied(customText), 400);
    return () => clearTimeout(t);
  }, [customText]);

  const custom = useMemo(() => parseCustomRanges(customApplied), [customApplied]);
  const liveCustomErrors = useMemo(() => parseCustomRanges(customText).errors, [customText]);

  const codepoints = useMemo(
    () => collectCodepoints(languages, custom.ranges),
    [languages, custom.ranges]
  );

  // Which wanted letters the font has (re-run when the font or the letter choice changes).
  useEffect(() => {
    if (!loaded) {
      setCoverage(null);
      return;
    }
    const controller = new AbortController();
    setCoverage(null);
    setBuilt(null);
    setAnalyzing({ done: 0, total: codepoints.length });
    analyzeCoverage(loaded, codepoints, controller.signal, (done, total) =>
      setAnalyzing({ done, total })
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setCoverage(result);
          setAnalyzing(null);
        }
      })
      .catch((err: unknown) => {
        if ((err as Error)?.name !== 'AbortError') {
          setLoadError(err instanceof Error ? err.message : 'Could not read the letters of this font.');
          setAnalyzing(null);
        }
      });
    return () => controller.abort();
  }, [loaded, codepoints]);

  const plans = useMemo(
    () => (coverage && loaded ? READER_SIZES.map((px) => planSize(coverage.glyphs, loaded.vertical, px)) : []),
    [coverage, loaded]
  );
  const totalBytes = plans.reduce((sum, p) => sum + p.bytes, 0);
  const largest = plans.reduce((max, p) => Math.max(max, p.bytes), 0);
  const oversized = plans.reduce((max, p) => Math.max(max, p.oversized), 0);

  const missingVietnamese = useMemo(() => {
    if (!coverage) return 0;
    const have = new Set(coverage.glyphs.map((g) => g.codepoint));
    return VIETNAMESE_LETTERS.filter((cp) => !have.has(cp)).length;
  }, [coverage]);

  const handleFile = async (file: File) => {
    buildAbortRef.current?.abort();
    setLoadError(null);
    setBuildError(null);
    setBuilt(null);
    setLoaded(null);
    setFileName(file.name);
    setReading(true);
    try {
      const buffer = await file.arrayBuffer();
      await yieldToBrowser(); // let "Reading font…" show before a long parse
      const font = loadFontFile(buffer, file.name);
      setLoaded(font);
      setPackName(font.name);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not read this font.');
    } finally {
      setReading(false);
    }
  };

  const toggleLanguage = (id: string) => {
    setLanguages((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBuild = async () => {
    if (!loaded || !coverage) return;
    const controller = new AbortController();
    buildAbortRef.current = controller;
    setBuildError(null);
    setBuilt(null);
    const encoded: EncodedPackSize[] = [];
    try {
      for (let i = 0; i < READER_SIZES.length; i++) {
        setBuilding({ sizeIndex: i, done: 0, total: coverage.glyphs.length });
        const size = await renderPackSize(loaded, coverage, READER_SIZES[i], controller.signal, (done, total) =>
          setBuilding({ sizeIndex: i, done, total })
        );
        encoded.push(encodePackSize(size)); // drop the 8-bit drawing right away
      }
      const name = packName.trim() || loaded.name;
      const blob = assembleFontPack(encoded, name);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      // Read the file back the way the e-reader does before offering it.
      const pack = parseFontPack(bytes);
      for (const s of pack.sizes) pack.glyphs(s);
      setBuilt({ bytes, fileName: packFileName(name), sizes: pack.sizes, pack });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setBuildError('Build cancelled.');
      } else {
        setBuildError(err instanceof Error ? err.message : 'Could not build the font pack.');
      }
    } finally {
      setBuilding(null);
      buildAbortRef.current = null;
    }
  };

  useEffect(() => () => buildAbortRef.current?.abort(), []);

  // Preview: the pack's own pixels at 16 gray levels, 1:1 like the e-reader screen.
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !built) return;
    const size = built.sizes.find((s) => s.px === previewPx) ?? built.sizes[0];
    const glyphs = built.pack.glyphs(size);
    const byCp = new Map(glyphs.map((g) => [g.codepoint, g]));
    const text = [...SAMPLE_BASE, ...languages.map((id) => SAMPLE_BY_LANGUAGE[id]).filter(Boolean)];
    const width = 684;
    const margin = 24;
    // Lay out words, wrapping at spaces (CJK text has none, so it wraps per letter).
    type Placed = { cp: number; x: number; line: number };
    const placed: Placed[] = [];
    const advanceOf = (cp: number) => byCp.get(cp)?.advance ?? Math.round(size.px / 2);
    const right = width - margin;
    let line = 0;
    for (const paragraph of text) {
      let x = margin;
      for (const word of paragraph.split(/(?<= )/)) {
        const cps = Array.from(word, (ch) => ch.codePointAt(0)!);
        const wordWidth = cps.reduce((sum, cp) => sum + (cp === 0x20 ? 0 : advanceOf(cp)), 0);
        if (x > margin && x + wordWidth > right) {
          line++;
          x = margin;
        }
        for (const cp of cps) {
          if (x + advanceOf(cp) > right && cp !== 0x20) {
            line++;
            x = margin;
          }
          placed.push({ cp, x, line });
          x += advanceOf(cp);
        }
      }
      line++;
    }
    const height = margin * 2 + line * size.lineHeight;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(width, height);
    image.data.fill(255);
    const setGray = (x: number, y: number, gray: number) => {
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const o = (y * width + x) * 4;
      image.data[o] = image.data[o + 1] = image.data[o + 2] = gray;
    };
    for (const p of placed) {
      const baseline = margin + p.line * size.lineHeight + size.lineHeight - size.baseLine;
      const g = byCp.get(p.cp);
      if (!g) {
        if (p.cp === 0x20) continue;
        // Not in the font: the e-reader draws it with its built-in font. Shown as a light box.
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
      const levels = built.pack.levels(size, g);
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
  }, [built, previewPx, languages]);

  const busy = reading || building !== null;
  const canBuild = !!loaded && !!coverage && !busy && coverage.glyphs.length > 0;
  const buildFraction = building
    ? (building.sizeIndex + (building.total ? building.done / building.total : 1)) / READER_SIZES.length
    : 0;

  return (
    <div className="space-y-4">
      <section className="border border-[#E3DFD6] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-6 items-center bg-[#C84B31] px-2 text-xs font-bold tracking-wide text-white uppercase">
            Font Builder
          </span>
          <h2 className="text-sm font-semibold text-[#1A1A18]">
            Make a reader font pack (.sfont) for SkelFih Reader
          </h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#5A5852]">
          A font pack holds your font already drawn at every reader size (20–44 px), so pages open and turn
          without any font work on the e-reader. English + Vietnamese is always included; add other languages
          only if you read them — each one makes the pack larger.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Settings */}
        <aside className="flex flex-col gap-3 lg:col-span-5 xl:col-span-4">
          <div className="border border-[#E3DFD6] bg-white p-4 shadow-xs">
            <h3 className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#1A1A18] uppercase">
              <Type className="h-4 w-4 text-[#C84B31]" />
              1 · Font file
            </h3>
            <div
              role="button"
              tabIndex={0}
              onClick={() => !busy && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !busy) fileInputRef.current?.click();
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files[0];
                if (file && !busy) void handleFile(file);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 border-2 border-dashed px-3 py-6 text-center transition ${
                dragging ? 'border-[#C84B31] bg-[#FAF9F6]' : 'border-[#CBC5B9] hover:border-[#C84B31]'
              }`}
            >
              {reading ? (
                <Loader2 className="h-6 w-6 animate-spin text-[#C84B31]" />
              ) : (
                <Upload className="h-6 w-6 text-[#5A5852]" />
              )}
              <div className="text-xs font-bold text-[#1A1A18]">
                {reading ? 'Reading font…' : fileName ?? 'Drop a .ttf / .otf / .woff font here'}
              </div>
              <div className="text-[11px] text-[#5A5852]">
                {loaded
                  ? `${loaded.name} · ${loaded.glyphCount.toLocaleString()} glyphs in the file`
                  : 'or click to choose a file'}
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".ttf,.otf,.woff,font/ttf,font/otf,font/woff"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = '';
              }}
            />
            {loadError && (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-[#C84B31]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {loadError}
              </p>
            )}
            {loaded && (
              <label className="mt-3 block">
                <span className="mb-1 block text-[11px] font-semibold text-[#1A1A18]">Name on the e-reader</span>
                <input
                  type="text"
                  value={packName}
                  maxLength={60}
                  onChange={(e) => {
                    setPackName(e.target.value);
                    setBuilt(null);
                  }}
                  className="w-full border border-[#E3DFD6] bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#1A1A18] outline-none focus:border-[#C84B31]"
                />
                <span className="mt-1 block font-mono text-[11px] text-[#5A5852]">
                  {packFileName(packName.trim() || loaded.name)}
                </span>
              </label>
            )}
          </div>

          <div className="border border-[#E3DFD6] bg-white p-4 shadow-xs">
            <h3 className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#1A1A18] uppercase">
              <Languages className="h-4 w-4 text-[#C84B31]" />
              2 · Letters
            </h3>
            <div className="space-y-1.5">
              <div className="flex items-start gap-2 border border-[#E3DFD6] bg-[#FAF9F6] px-2.5 py-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5A5852]" />
                <div>
                  <div className="text-xs font-bold text-[#1A1A18]">English + Vietnamese</div>
                  <div className="text-[11px] text-[#5A5852]">
                    Always included · Latin, Vietnamese, Greek, punctuation, currency, arrows
                  </div>
                </div>
              </div>
              {LANGUAGE_SETS.map((set) => (
                <label
                  key={set.id}
                  className={`flex cursor-pointer items-start gap-2 border px-2.5 py-2 transition ${
                    languages.includes(set.id)
                      ? 'border-[#C84B31] bg-[#FAF9F6]'
                      : 'border-[#E3DFD6] hover:border-[#CBC5B9]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={languages.includes(set.id)}
                    disabled={busy}
                    onChange={() => toggleLanguage(set.id)}
                    className="mt-0.5 h-3.5 w-3.5 accent-[#C84B31]"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#1A1A18]">{set.label}</div>
                    <div className="text-[11px] text-[#5A5852]">{set.note}</div>
                  </div>
                </label>
              ))}
            </div>
            <label className="mt-3 block">
              <span className="mb-1 block text-[11px] font-semibold text-[#1A1A18]">Extra Unicode ranges</span>
              <textarea
                value={customText}
                disabled={busy}
                onChange={(e) => setCustomText(e.target.value)}
                rows={2}
                placeholder="U+0400-04FF, U+20AC"
                className="w-full resize-y border border-[#E3DFD6] bg-[#FAF9F6] px-2.5 py-1.5 font-mono text-xs text-[#1A1A18] outline-none focus:border-[#C84B31]"
              />
              <span className="block text-[11px] text-[#5A5852]">
                Hex code points or ranges, separated by commas or spaces.
              </span>
              {liveCustomErrors.length > 0 && (
                <span className="mt-1 block text-[11px] text-[#C84B31]">
                  Not understood (ignored): {liveCustomErrors.join(', ')}
                </span>
              )}
            </label>
          </div>
        </aside>

        {/* Summary, build, preview */}
        <div className="flex flex-col gap-3 lg:col-span-7 xl:col-span-8">
          <div className="border border-[#E3DFD6] bg-white p-4 shadow-xs">
            <h3 className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-[#1A1A18] uppercase">
              <Ruler className="h-4 w-4 text-[#C84B31]" />
              3 · Sizes
            </h3>
            {!loaded && <p className="text-xs text-[#5A5852]">Choose a font to see what the pack will hold.</p>}
            {loaded && analyzing && (
              <p className="flex items-center gap-2 text-xs text-[#5A5852]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C84B31]" />
                Finding letters… {analyzing.total ? Math.round((analyzing.done / analyzing.total) * 100) : 0}%
              </p>
            )}
            {loaded && coverage && (
              <>
                <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                  <div className="border border-[#E3DFD6] bg-[#FAF9F6] px-2 py-2">
                    <div className="font-mono text-sm font-bold text-[#1A1A18]">
                      {codepoints.length.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-[#5A5852]">letters wanted</div>
                  </div>
                  <div className="border border-[#E3DFD6] bg-[#FAF9F6] px-2 py-2">
                    <div className="font-mono text-sm font-bold text-[#1A1A18]">
                      {coverage.glyphs.length.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-[#5A5852]">in this font</div>
                  </div>
                  <div className="border border-[#E3DFD6] bg-[#FAF9F6] px-2 py-2">
                    <div className="font-mono text-sm font-bold text-[#1A1A18]">{formatBytes(totalBytes)}</div>
                    <div className="text-[11px] text-[#5A5852]">file size</div>
                  </div>
                </div>
                {coverage.missing > 0 && (
                  <p className="mb-2 text-[11px] text-[#5A5852]">
                    {coverage.missing.toLocaleString()} wanted letters are not in this font; the e-reader draws
                    those with its built-in font.
                  </p>
                )}
                {missingVietnamese > 0 && (
                  <p className="mb-2 flex items-start gap-1.5 text-xs text-[#C84B31]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    This font lacks {missingVietnamese} Vietnamese letters. Vietnamese text will mix this font
                    with the built-in one.
                  </p>
                )}
                {oversized > 0 && (
                  <p className="mb-2 text-[11px] text-[#5A5852]">
                    {oversized} very large letters (over 255 px) are left out at the largest size.
                  </p>
                )}
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E3DFD6] text-left text-[11px] text-[#5A5852]">
                      <th className="py-1.5 font-semibold">Size</th>
                      <th className="py-1.5 font-semibold">Line height</th>
                      <th className="py-1.5 font-semibold">Letters</th>
                      <th className="py-1.5 text-right font-semibold">Memory on the e-reader</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {plans.map((p) => (
                      <tr key={p.px} className="border-b border-[#E3DFD6]/80">
                        <td className="py-1.5 font-bold text-[#1A1A18]">
                          {p.px} px{p.px === 30 ? <span className="font-sans text-[#5A5852]"> · default</span> : null}
                        </td>
                        <td className="py-1.5 text-[#5A5852]">{p.metrics.lineHeight} px</td>
                        <td className="py-1.5 text-[#5A5852]">{p.letters.toLocaleString()}</td>
                        <td
                          className={`py-1.5 text-right ${
                            p.bytes > LARGE_SIZE_BYTES ? 'font-bold text-[#C84B31]' : 'text-[#1A1A18]'
                          }`}
                        >
                          {formatBytes(p.bytes)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {largest > LARGE_SIZE_BYTES && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-[#C84B31]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Sizes over {formatBytes(LARGE_SIZE_BYTES)} may not fit in the e-reader’s memory next to a
                    large book; it then uses its built-in font. Pick fewer languages or read at a smaller size.
                  </p>
                )}
              </>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {building ? (
                <button
                  type="button"
                  onClick={() => buildAbortRef.current?.abort()}
                  className="flex items-center gap-1.5 border border-[#E3DFD6] bg-[#FAF9F6] px-4 py-2 text-xs font-bold text-[#1A1A18] transition hover:border-[#C84B31]"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canBuild}
                  onClick={() => void handleBuild()}
                  className="flex items-center gap-1.5 bg-[#1F2937] px-4 py-2 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Hammer className="h-3.5 w-3.5" />
                  Build font pack
                </button>
              )}
              {built && !building && (
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(new Blob([built.bytes], { type: 'application/octet-stream' }), built.fileName)
                  }
                  className="flex items-center gap-1.5 bg-[#C84B31] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download {built.fileName} ({formatBytes(built.bytes.length)})
                </button>
              )}
            </div>
            {building && (
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[11px] text-[#5A5852]">
                  <span>
                    Drawing {READER_SIZES[building.sizeIndex]} px ({building.sizeIndex + 1} of {READER_SIZES.length})
                  </span>
                  <span className="font-mono">{Math.round(buildFraction * 100)}%</span>
                </div>
                <div className="h-2 w-full bg-[#EFECE5]">
                  <div className="h-2 bg-[#C84B31] transition-[width]" style={{ width: `${buildFraction * 100}%` }} />
                </div>
              </div>
            )}
            {buildError && <p className="mt-2 text-xs text-[#C84B31]">{buildError}</p>}
          </div>

          {built && (
            <div className="border border-[#E3DFD6] bg-white p-4 shadow-xs">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#1A1A18] uppercase">
                  <Check className="h-4 w-4 text-[#C84B31]" />
                  4 · Preview &amp; copy to the card
                </h3>
                <div className="flex flex-wrap gap-1">
                  {built.sizes.map((s) => (
                    <button
                      key={s.px}
                      type="button"
                      onClick={() => setPreviewPx(s.px)}
                      className={`px-2 py-1 font-mono text-[11px] font-bold transition ${
                        previewPx === s.px
                          ? 'bg-[#1F2937] text-white'
                          : 'border border-[#E3DFD6] text-[#5A5852] hover:border-[#C84B31]'
                      }`}
                    >
                      {s.px}
                    </button>
                  ))}
                </div>
              </div>
              <p className="mb-2 text-[11px] text-[#5A5852]">
                The pack’s own pixels at 16 gray levels, shown 1:1 like the e-reader screen. Light boxes are
                letters this font does not have (the e-reader draws them with its built-in font).
              </p>
              <div className="keep-paper-bg overflow-auto border border-[#E3DFD6]">
                <canvas ref={previewCanvasRef} className="pixelated block" />
              </div>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-[#1A1A18]">
                <li>
                  Copy <span className="font-mono font-bold">{built.fileName}</span> to the microSD card, into{' '}
                  <span className="font-mono">/metalio/e-ink/fonts_ttf/</span> (or <span className="font-mono">/fonts/</span>,
                  or the card’s top folder).
                </li>
                <li>
                  On the e-reader: <strong>Settings → Reading font</strong>, and pick{' '}
                  <strong>{built.fileName.slice(0, -SFONT_EXTENSION.length)}</strong> (marked PACK). You can also tap
                  the file in Files.
                </li>
                <li className="text-[#5A5852]">
                  The .ttf itself is not needed on the card for this pack. Every reader size is inside the one file.
                </li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
