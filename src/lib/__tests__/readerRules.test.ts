import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, DEVICE_PRESETS } from '../../constants/devices';
import type { PageItem, QueuedDocument } from '../../types/converter';
import type { ReaderChoice } from '../../types/reader';
import {
  convertibleDocuments,
  formatNames,
  formatProblem,
  formatsForReader,
  isExactCopy,
  ownFormat,
  textBooksLeftOut,
} from '../readerRules';

const reader = (deviceId: string, firmware: ReaderChoice['firmware'] = 'skelfih'): ReaderChoice => ({
  deviceId,
  firmware,
  customWidth: 684,
  customHeight: 1216,
  customPpi: 297,
});

const page = (included = true): PageItem => ({
  id: 'p',
  sourceIndex: 0,
  label: 'Page 1',
  width: 100,
  height: 150,
  included,
  isCover: true,
  extraRotation: 0,
  thumbnailUrl: '',
});

const doc = (patch: Partial<QueuedDocument>): QueuedDocument => ({
  id: patch.title ?? 'd',
  file: new File([], 'x'),
  type: 'cbz',
  title: 'd',
  author: '',
  publisher: '',
  language: 'en',
  pageCount: 1,
  pages: [page()],
  status: 'ready',
  ...patch,
});

const EPUB_ONLY = { ...DEFAULT_SETTINGS, outputFormats: { epub: true, xtc: false } };
const XTC_ONLY = { ...DEFAULT_SETTINGS, outputFormats: { epub: false, xtc: true } };
const BOTH = { ...DEFAULT_SETTINGS, outputFormats: { epub: true, xtc: true } };

describe('format per reader and firmware', () => {
  it('depends on the firmware for the Metalio only', () => {
    expect(ownFormat(reader('metalio-4-plus', 'skelfih'))).toBe('epub');
    expect(ownFormat(reader('metalio-4-plus', 'stock'))).toBe('xtch');
    expect(ownFormat(reader('kindle-pw', 'stock'))).toBe('epub');
    expect(ownFormat(reader('xteink-x4', 'skelfih'))).toBe('xtch');
  });

  it('is .xtch for Xteink and EPUB for all others', () => {
    const own = Object.fromEntries(DEVICE_PRESETS.map((d) => [d.id, ownFormat(reader(d.id))]));
    expect(own).toEqual({
      'metalio-4-plus': 'epub',
      'xteink-x4': 'xtch',
      'xteink-x3': 'xtch',
      'boox-palma': 'epub',
      'kindle-pw': 'epub',
      'kobo-clara': 'epub',
      custom: 'epub',
    });
  });

  it('switches on exactly one format, whatever was on before', () => {
    for (const d of DEVICE_PRESETS) {
      for (const firmware of ['skelfih', 'stock'] as const) {
        const { outputFormats } = formatsForReader(reader(d.id, firmware), '2bit');
        expect(outputFormats.epub).not.toBe(outputFormats.xtc);
      }
    }
  });

  it('starts with what Skelfih Reader shows pixel for pixel', () => {
    expect(DEFAULT_SETTINGS.outputFormats).toEqual(
      formatsForReader(reader('metalio-4-plus'), '2bit').outputFormats
    );
    expect(DEFAULT_SETTINGS.epubComicProfile).toBe('eink-16gray');
    expect(DEFAULT_SETTINGS.epubApplyDithering).toBe(true);
  });

  it('says when a chosen format does not suit the reader', () => {
    expect(formatProblem(reader('metalio-4-plus'), EPUB_ONLY)).toBeNull();
    expect(formatProblem(reader('metalio-4-plus'), BOTH)).toContain('Skelfih Reader cannot open');
    expect(formatProblem(reader('metalio-4-plus', 'stock'), XTC_ONLY)).toBeNull();
    expect(formatProblem(reader('kindle-pw'), BOTH)).toContain('Kindle Paperwhite');
    expect(formatProblem(reader('xteink-x3'), XTC_ONLY)).toBeNull();
  });

  it('names the formats in plain words', () => {
    expect(formatNames(EPUB_ONLY)).toBe('EPUB');
    expect(formatNames(BOTH)).toBe('.xtch and EPUB');
    expect(formatNames({ ...XTC_ONLY, xtcBitDepth: '1bit' })).toBe('.xtc');
  });
});

describe('which files are converted', () => {
  const comic = doc({ title: 'comic' });
  const text = doc({ title: 'text', type: 'epub', epubKind: 'reflowable' });
  const damaged = doc({ title: 'damaged', status: 'error', pages: [] });
  const loading = doc({ title: 'loading', status: 'loading', pages: [] });
  const empty = doc({ title: 'empty', pages: [page(false)] });
  const all = [comic, text, damaged, loading, empty];

  it('leaves out damaged, loading and empty files', () => {
    expect(convertibleDocuments(all, EPUB_ONLY).map((d) => d.title)).toEqual(['comic', 'text']);
  });

  it('leaves out text books when EPUB is off, and says which', () => {
    expect(convertibleDocuments(all, XTC_ONLY).map((d) => d.title)).toEqual(['comic']);
    expect(textBooksLeftOut(all, XTC_ONLY).map((d) => d.title)).toEqual(['text']);
    expect(textBooksLeftOut(all, BOTH)).toEqual([]);
  });

  it('converts nothing without a format', () => {
    const none = { ...DEFAULT_SETTINGS, outputFormats: { epub: false, xtc: false } };
    expect(convertibleDocuments(all, none)).toEqual([]);
  });

  it('copies .xtch pages exactly only into an EPUB alone', () => {
    const xtch = { type: 'xtch' } as const;
    expect(isExactCopy(xtch, EPUB_ONLY)).toBe(true);
    expect(isExactCopy(xtch, BOTH)).toBe(false);
    expect(isExactCopy(xtch, { ...EPUB_ONLY, preserveXtcLossless: false })).toBe(false);
    expect(isExactCopy({ type: 'cbz' }, EPUB_ONLY)).toBe(false);
  });
});
