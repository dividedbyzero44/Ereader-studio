import { LoaderCircle, MoveHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  getEpubProfileSpec,
  prepareSourcePageAndSlices,
  renderFittedSliceCanvas,
  renderProcessedSlice,
} from '../../lib/conversionPipeline';
import type { SlicePlan } from '../../lib/pageSplitter';
import { isExactCopy } from '../../lib/readerRules';
import type { ConversionSettings, PageItem, QueuedDocument } from '../../types/converter';
import { ReaderStage } from '../ReaderStage';
import { Choice, SelectField } from '../ui/controls';

/** What the toolbar above the page switches. */
export interface PageViewOptions {
  compare: boolean;
  realSize: boolean;
  framed: boolean;
}

interface PageViewProps {
  document: QueuedDocument;
  page: PageItem;
  settings: ConversionSettings;
  view: PageViewOptions;
}

type Format = 'epub' | 'xtc';

/** Settings that change only tones or the fit, not which part of the page is shown. */
const TONE_KEYS = new Set<keyof ConversionSettings>([
  'dithering',
  'autoLevels',
  'contrast',
  'brightness',
  'gamma',
  'sharpen',
  'invert',
  'fitMode',
  'padColor',
  'outputFormats',
  'xtcBitDepth',
  'epubImageFormat',
  'epubJpegQuality',
  'epubApplyDithering',
  'epubComicProfile',
  'preserveXtcLossless',
  'showLivePreview',
]);

const shapeKey = (doc: QueuedDocument, page: PageItem, settings: ConversionSettings) =>
  JSON.stringify([
    doc.id,
    page.id,
    page.extraRotation,
    page.isCover,
    Object.entries(settings).filter(([k]) => !TONE_KEYS.has(k as keyof ConversionSettings)),
  ]);

/** "R · 1/2" from the page splitter in plain words. */
function partName(label: string): string {
  return label
    .replace(/^R\b/, 'Right half')
    .replace(/^L\b/, 'Left half')
    .replace(/^Spread$/, 'Both pages')
    .replace(/^Full$/, 'Whole page')
    .replace(' · ', ', part ')
    .replace(/^(\d+)\/(\d+)$/, 'Part $1 of $2')
    .replace(/part (\d+)\/(\d+)$/, 'part $1 of $2')
    .replace(/^Strip (\d+)\/(\d+)$/, 'Strip $1 of $2');
}

function turned(source: HTMLCanvasElement, degrees: number): HTMLCanvasElement {
  const angle = ((degrees % 360) + 360) % 360;
  if (angle === 0) return source;
  const swap = angle !== 180;
  const out = window.document.createElement('canvas');
  out.width = swap ? source.height : source.width;
  out.height = swap ? source.width : source.height;
  const ctx = out.getContext('2d');
  if (!ctx) return source;
  ctx.imageSmoothingEnabled = false; // quarter turns keep every pixel as it is
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  return out;
}

function copyTo(target: HTMLCanvasElement | null, source: HTMLCanvasElement) {
  if (!target) return;
  target.width = source.width;
  target.height = source.height;
  target.getContext('2d')?.drawImage(source, 0, 0);
}

interface Shown {
  width: number;
  height: number;
  parts: string[];
  exact: boolean;
}

/**
 * One page as the reader shows it, with the original beside it behind a movable line.
 * Pages for a reader held on its side are shown the way they are read, not the way they are stored.
 */
export function PageView({ document, page, settings, view }: PageViewProps) {
  const [part, setPart] = useState(0);
  const [line, setLine] = useState(50);
  const [format, setFormat] = useState<Format>('epub');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  const readerCanvas = useRef<HTMLCanvasElement>(null);
  const originalCanvas = useRef<HTMLCanvasElement>(null);
  const prepared = useRef<{ key: string; canvas: HTMLCanvasElement; slices: SlicePlan[] } | null>(null);

  const both = settings.outputFormats.epub && settings.outputFormats.xtc;
  const shownFormat: Format = both ? format : settings.outputFormats.xtc ? 'xtc' : 'epub';
  const exact = isExactCopy(document, settings);
  const { id, handle } = document;
  const documentRef = useRef(document);
  documentRef.current = document;

  useEffect(() => setPart(0), [page.id]);

  useEffect(() => {
    if (!handle) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setBusy(true);
      setError(null);
      try {
        if (exact) {
          const canvas = turned(await handle.renderPage(page.sourceIndex, 0, 0), page.extraRotation);
          if (cancelled) return;
          copyTo(readerCanvas.current, canvas);
          setShown({ width: canvas.width, height: canvas.height, parts: [], exact: true });
          return;
        }

        const key = shapeKey(documentRef.current, page, settings);
        if (prepared.current?.key !== key) {
          const made = await prepareSourcePageAndSlices(documentRef.current, page, settings);
          if (cancelled) return;
          prepared.current = { key, canvas: made.preparedCanvas, slices: made.slices };
        }
        const { canvas: source, slices } = prepared.current;
        const slice = slices[Math.min(part, slices.length - 1)];
        const epub = getEpubProfileSpec(settings);
        const result =
          shownFormat === 'xtc'
            ? renderProcessedSlice(source, slice, settings).previewCanvas
            : epub.isFullColor
              ? renderFittedSliceCanvas(source, slice, settings)
              : renderProcessedSlice(source, slice, settings, epub.levels).previewCanvas;
        copyTo(readerCanvas.current, turned(result, -slice.postRotation));
        copyTo(
          originalCanvas.current,
          renderFittedSliceCanvas(source, { ...slice, postRotation: 0 }, settings)
        );
        setShown({
          width: slice.logicalWidth,
          height: slice.logicalHeight,
          parts: slices.map((s) => partName(s.label)),
          exact: false,
        });
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'This page could not be shown.');
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id, handle, page, settings, part, shownFormat, exact]);

  const compare = view.compare && !!shown && !shown.exact;
  const parts = shown?.parts ?? [];

  return (
    <div className="relative flex min-h-0 flex-1 flex-col" aria-busy={busy}>
      {error && (
        <p role="alert" className="bg-panel px-3.5 py-2 text-sm text-bad">
          This page could not be shown. {error}
        </p>
      )}
      <ReaderStage
        width={shown?.width ?? settings.customWidth}
        height={shown?.height ?? settings.customHeight}
        framed={view.framed}
        realSize={view.realSize}
        screenClass={shown ? '' : 'invisible'}
      >
        <canvas ref={readerCanvas} role="img" aria-label="Page as the reader shows it" />
        <canvas
          ref={originalCanvas}
          role="img"
          aria-label="Original page"
          hidden={!compare}
          style={{ clipPath: `inset(0 ${100 - line}% 0 0)` }}
          className="absolute inset-0"
        />
        {compare && (
          <>
            <span
              aria-hidden="true"
              style={{ left: `${line}%` }}
              className="absolute inset-y-0 -ml-px w-0.5 bg-chosen outline-1 outline-white"
            >
              <MoveHorizontal className="absolute top-1/2 left-1/2 h-8 w-8 -translate-1/2 rounded-full bg-chosen p-1.5 text-chosen-ink outline-2 outline-white" />
            </span>
            <Tag side="left" className="max-lg:hidden">
              Original
            </Tag>
            <Tag side="right" className="max-lg:hidden">
              Reader
            </Tag>
            <input
              type="range"
              min={0}
              max={100}
              value={line}
              aria-label="Move the line between the original and the reader page"
              onChange={(e) => setLine(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </>
        )}
      </ReaderStage>
      {compare && (
        <>
          <Tag side="left" className="lg:hidden">
            Original
          </Tag>
          <Tag side="right" className="lg:hidden">
            Reader
          </Tag>
        </>
      )}

      <div className="on-bench pointer-events-none absolute inset-x-2 bottom-2 flex flex-wrap items-end gap-2 text-ink *:pointer-events-auto lg:inset-x-3.5 lg:bottom-3">
        {parts.length > 1 &&
          (parts.length <= 3 ? (
            <Choice
              label="Part of this page"
              hideLabel
              compact
              value={String(Math.min(part, parts.length - 1))}
              onChange={(v) => setPart(Number(v))}
              options={parts.map((label, i) => ({ value: String(i), label }))}
            />
          ) : (
            <SelectField
              label="Part of this page"
              hideLabel
              value={String(Math.min(part, parts.length - 1))}
              onChange={(v) => setPart(Number(v))}
              options={parts.map((label, i) => ({ value: String(i), label }))}
            />
          ))}
        {both && (
          <Choice<Format>
            label="Show the page of this file"
            hideLabel
            compact
            value={format}
            onChange={setFormat}
            options={[
              { value: 'epub', label: 'EPUB' },
              { value: 'xtc', label: settings.xtcBitDepth === '2bit' ? '.xtch' : '.xtc' },
            ]}
          />
        )}
        {busy && (
          <LoaderCircle
            aria-label="Drawing the page"
            className="mb-2 ml-auto h-5 w-5 animate-spin text-bench-ink"
          />
        )}
      </div>
    </div>
  );
}

/** On the page itself, or on a phone, where the page is small, beside it. */
function Tag({ side, className, children }: { side: 'left' | 'right'; className: string; children: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-2 rounded-xs bg-black px-1.5 py-0.5 text-xs font-semibold text-white ${
        side === 'left' ? 'left-2' : 'right-2'
      } ${className}`}
    >
      {children}
    </span>
  );
}
