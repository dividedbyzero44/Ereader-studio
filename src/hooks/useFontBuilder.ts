import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collectCodepoints, parseCustomRanges } from '../lib/fontCharsets';
import {
  SFONT_EXTENSION,
  assembleFontPack,
  encodePackSize,
  parseFontPack,
  type EncodedPackSize,
  type ParsedPackSize,
} from '../lib/fontPackEncoder';
import { READER_SIZES, planSize } from '../lib/fontPackLayout';
import {
  analyzeCoverage,
  loadFontFile,
  renderPackSize,
  type FontCoverage,
  type LoadedFont,
} from '../lib/fontRasterizer';

/**
 * The 94 letters only Vietnamese needs, the same as VietnameseOnlyLetter() on the e-reader. Its
 * built-in font does not have them; they come from the Vietnamese language pack.
 */
const VIETNAMESE_LETTERS: number[] = (() => {
  const out = Array.from('ƠơƯư', (ch) => ch.codePointAt(0)!);
  for (let cp = 0x1ea0; cp <= 0x1ef9; cp++) out.push(cp);
  return out;
})();

/** FAT-safe file name for the pack. */
export function packFileName(name: string): string {
  const clean = name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().replace(/^\.+/, '');
  return `${clean || 'Font'}${SFONT_EXTENSION}`;
}

const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 30));

interface BuildProgress {
  sizeIndex: number;
  done: number;
  total: number;
}

export interface BuiltPack {
  bytes: Uint8Array<ArrayBuffer>;
  fileName: string;
  sizes: ParsedPackSize[];
  pack: ReturnType<typeof parseFontPack>;
}

/** Everything the font pack tool knows and does, apart from how it looks. */
export function useFontBuilder() {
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
  const buildAbort = useRef<AbortController | null>(null);

  // Custom ranges apply a moment after typing stops.
  useEffect(() => {
    const t = setTimeout(() => setCustomApplied(customText), 400);
    return () => clearTimeout(t);
  }, [customText]);

  const custom = useMemo(() => parseCustomRanges(customApplied), [customApplied]);
  const customErrors = useMemo(() => parseCustomRanges(customText).errors, [customText]);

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
    analyzeCoverage(loaded, codepoints, controller.signal, (done, total) => setAnalyzing({ done, total }))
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
    () =>
      coverage && loaded ? READER_SIZES.map((px) => planSize(coverage.glyphs, loaded.vertical, px)) : [],
    [coverage, loaded]
  );

  const missingVietnamese = useMemo(() => {
    if (!coverage) return 0;
    const have = new Set(coverage.glyphs.map((g) => g.codepoint));
    return VIETNAMESE_LETTERS.filter((cp) => !have.has(cp)).length;
  }, [coverage]);

  const busy = reading || building !== null;

  const openFont = useCallback(async (file: File) => {
    buildAbort.current?.abort();
    setLoadError(null);
    setBuildError(null);
    setBuilt(null);
    setLoaded(null);
    setFileName(file.name);
    setReading(true);
    try {
      const buffer = await file.arrayBuffer();
      await yieldToBrowser(); // let "Reading the font…" show before a long parse
      const font = loadFontFile(buffer, file.name);
      setLoaded(font);
      setPackName(font.name);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not read this font.');
    } finally {
      setReading(false);
    }
  }, []);

  const rename = (name: string) => {
    setPackName(name);
    setBuilt(null);
  };

  const toggleLanguage = (id: string) =>
    setLanguages((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const build = async () => {
    if (!loaded || !coverage) return;
    const controller = new AbortController();
    buildAbort.current = controller;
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
      const bytes = new Uint8Array(await assembleFontPack(encoded, name).arrayBuffer());
      // Read the file back the way the e-reader does before offering it.
      const pack = parseFontPack(bytes);
      for (const s of pack.sizes) pack.glyphs(s);
      setBuilt({ bytes, fileName: packFileName(name), sizes: pack.sizes, pack });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setBuildError('Stopped. Nothing was built.');
      } else {
        setBuildError(err instanceof Error ? err.message : 'Could not build the font pack.');
      }
    } finally {
      setBuilding(null);
      buildAbort.current = null;
    }
  };

  useEffect(() => () => buildAbort.current?.abort(), []);

  return {
    fileName,
    loaded,
    reading,
    loadError,
    packName,
    outputName: packFileName(packName.trim() || loaded?.name || ''),
    rename,
    languages,
    toggleLanguage,
    customText,
    setCustomText,
    customErrors,
    wanted: codepoints.length,
    coverage,
    analyzing,
    plans,
    totalBytes: plans.reduce((sum, p) => sum + p.bytes, 0),
    oversized: plans.reduce((max, p) => Math.max(max, p.oversized), 0),
    missingVietnamese,
    busy,
    canBuild: !!loaded && !!coverage && !busy && coverage.glyphs.length > 0,
    building,
    buildPercent: building
      ? ((building.sizeIndex + (building.total ? building.done / building.total : 1)) / READER_SIZES.length) * 100
      : 0,
    buildError,
    built,
    openFont,
    build,
    stop: () => buildAbort.current?.abort(),
  };
}

export type FontBuilderState = ReturnType<typeof useFontBuilder>;
