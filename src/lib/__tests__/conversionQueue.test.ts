import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../constants/devices';
import type { ConversionProgress, GeneratedArtifact, QueuedDocument } from '../../types/converter';
import { runConversionQueue, type ConvertDocuments } from '../conversionQueue';

const doc = (title: string): QueuedDocument => ({
  id: title,
  file: new File([], title),
  type: 'cbz',
  title,
  author: '',
  publisher: '',
  language: 'en',
  pageCount: 1,
  pages: [],
  status: 'ready',
});

const artifact = (title: string): GeneratedArtifact => ({
  id: title,
  filename: `${title}.epub`,
  format: 'epub',
  blob: new Blob([title]),
  sizeBytes: title.length,
  pageCount: 1,
  dimensionsLabel: '1×1',
});

const progress = (overallPercent: number): ConversionProgress => ({
  docIndex: 0,
  docTotal: 1,
  docTitle: '',
  pageIndex: 1,
  pageTotal: 1,
  sliceIndex: 1,
  sliceTotal: 1,
  overallPercent,
  stageLabel: '',
});

const docs = ['one', 'two', 'three'].map(doc);
const names = (list: GeneratedArtifact[]) => list.map((a) => a.filename);

describe('runConversionQueue', () => {
  it('keeps the finished files when one is damaged, and goes on with the next', async () => {
    const convert: ConvertDocuments = async ([d]) => {
      if (d.title === 'two') throw new Error('Failed to decode "003.png"');
      return [artifact(d.title)];
    };
    const out = await runConversionQueue(docs, DEFAULT_SETTINGS, () => {}, new AbortController().signal, convert);
    expect(names(out.artifacts)).toEqual(['one.epub', 'three.epub']);
    expect(out.failures).toEqual([
      { documentId: 'two', title: 'two', message: 'Failed to decode "003.png"' },
    ]);
    expect(out.cancelled).toBe(false);
  });

  it('keeps the finished files after Cancel and starts no new one', async () => {
    const controller = new AbortController();
    const started: string[] = [];
    const convert: ConvertDocuments = async ([d], _settings, _onProgress, signal) => {
      started.push(d.title);
      if (d.title === 'two') {
        controller.abort();
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
      }
      return [artifact(d.title)];
    };
    const out = await runConversionQueue(docs, DEFAULT_SETTINGS, () => {}, controller.signal, convert);
    expect(names(out.artifacts)).toEqual(['one.epub']);
    expect(started).toEqual(['one', 'two']);
    expect(out.cancelled).toBe(true);
    expect(out.failures).toEqual([]);
  });

  it('stops between two files as well', async () => {
    const controller = new AbortController();
    const convert: ConvertDocuments = async ([d]) => {
      controller.abort();
      return [artifact(d.title)];
    };
    const out = await runConversionQueue(docs, DEFAULT_SETTINGS, () => {}, controller.signal, convert);
    expect(names(out.artifacts)).toEqual(['one.epub']);
    expect(out.cancelled).toBe(true);
  });

  it('reports progress over the whole queue, never going back', async () => {
    const seen: ConversionProgress[] = [];
    const convert: ConvertDocuments = async ([d], _settings, onProgress) => {
      onProgress(progress(50));
      onProgress(progress(98));
      return [artifact(d.title)];
    };
    await runConversionQueue(docs, DEFAULT_SETTINGS, (p) => seen.push(p), new AbortController().signal, convert);
    expect(seen.map((p) => p.docIndex)).toEqual([0, 0, 1, 1, 2, 2]);
    expect(seen.every((p) => p.docTotal === 3)).toBe(true);
    expect(seen.map((p) => p.overallPercent)).toEqual([17, 33, 50, 66, 83, 99]);
  });
});
