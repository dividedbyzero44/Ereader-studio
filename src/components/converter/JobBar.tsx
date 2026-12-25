import JSZip from 'jszip';
import { Download, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { resolveDeviceDimensions } from '../../constants/devices';
import { runConversionBatch } from '../../lib/conversionPipeline';
import { runConversionQueue, type QueueResult } from '../../lib/conversionQueue';
import { triggerDownload } from '../../lib/download';
import { uniqueNames } from '../../lib/fileIntake';
import { formatBytes } from '../../lib/fontPackLayout';
import { countText, plural } from '../../lib/pageCounts';
import { convertibleDocuments, formatNames, textBooksLeftOut } from '../../lib/readerRules';
import type {
  ConversionProgress,
  ConversionSettings,
  GeneratedArtifact,
  QueuedDocument,
} from '../../types/converter';
import { Button, IconButton, MainButton, Note, Progress } from '../ui/controls';

interface JobBarProps {
  documents: QueuedDocument[];
  settings: ConversionSettings;
  /** True while files are being converted. */
  running: boolean;
  onRunningChange: (running: boolean) => void;
  /** The finished files; they stay until the user closes them or converts again. */
  result: QueueResult | null;
  onResultChange: (result: QueueResult | null) => void;
}

/** The line at the bottom: what will be made, the main button, progress, and the finished files. */
export function JobBar({
  documents,
  settings,
  running,
  onRunningChange,
  result,
  onResultChange: setResult,
}: JobBarProps) {
  const [progress, setProgress] = useState<ConversionProgress | null>(null);
  const abort = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const list = convertibleDocuments(documents, settings);
  const formats = formatNames(settings);
  const device = resolveDeviceDimensions(settings);
  const leftOut =
    documents.filter((d) => d.status === 'error').length + textBooksLeftOut(documents, settings).length;
  const loading = documents.some((d) => d.status === 'loading');

  const convert = async () => {
    const controller = new AbortController();
    abort.current = controller;
    setResult(null);
    setProgress(null);
    onRunningChange(true);
    const out = await runConversionQueue(list, settings, setProgress, controller.signal, runConversionBatch);
    setResult(out);
    onRunningChange(false);
  };

  useEffect(() => () => abort.current?.abort(), []);

  // The button that was pressed goes away or is off now; keep the keyboard at the news.
  const finished = result !== null;
  useEffect(() => {
    if (running || finished) heading.current?.focus();
  }, [running, finished]);

  return (
    <>
      {(running || result) && (
        <div className="max-h-[55vh] overflow-y-auto border-b border-line px-3.5 py-3 lg:max-h-[40vh]">
          <div className="flex items-center justify-between gap-3">
            <h2 ref={heading} tabIndex={-1} role="status" className="text-[17px] font-bold outline-none">
              {running ? 'Converting' : result && resultTitle(result)}
            </h2>
            {result && !running && (
              <IconButton icon={X} label="Close the list of finished files" onClick={() => setResult(null)} />
            )}
          </div>
          {running ? (
            <Running
              progress={progress}
              showPages={settings.showLivePreview}
              onCancel={() => abort.current?.abort()}
            />
          ) : (
            result && <Finished result={result} />
          )}
        </div>
      )}

      <div className="flex min-h-[62px] items-center gap-3 px-3.5 py-2 lg:gap-5">
        <p role="status" className="min-w-0 flex-1 text-[13px] leading-snug lg:text-sm">
          <b className="lg:text-[15px]">
            {list.length > 0
              ? `${plural(list.length, 'file')}, ${countText(list, settings)}`
              : loading
                ? 'Reading…'
                : 'No files ready'}
          </b>
          <br />
          {formats
            ? `${formats} for ${device.preset.name}, ${device.portraitWidth}×${device.portraitHeight}`
            : 'No file type chosen'}
          {leftOut > 0 && <span className="text-bad"> · {plural(leftOut, 'file')} left out</span>}
        </p>
        <MainButton
          disabled={list.length === 0 || running}
          onClick={() => void convert()}
          className="min-w-36 lg:min-w-60"
        >
          {running ? 'Converting…' : list.length > 0 ? `Convert ${plural(list.length, 'file')}` : 'Convert'}
        </MainButton>
      </div>
    </>
  );
}

function resultTitle({ artifacts, cancelled }: QueueResult): string {
  const n = artifacts.length;
  const ready = n === 1 ? 'Your file is ready' : `Your ${n} files are ready`;
  if (cancelled) return n === 0 ? 'Stopped. No file was finished.' : `Stopped. ${ready}.`;
  return n === 0 ? 'Nothing could be converted' : ready;
}

function Running({
  progress,
  showPages,
  onCancel,
}: {
  progress: ConversionProgress | null;
  showPages: boolean;
  onCancel: () => void;
}) {
  // After its last page a file is still being put together.
  const packing = progress !== null && /^(Packing|Building|Updating)/.test(progress.stageLabel);
  return (
    <div className="mt-2 flex items-start gap-4">
      {showPages && progress?.previewDataUrl && (
        <img
          src={progress.previewDataUrl}
          alt="Page being converted"
          className="max-h-40 max-w-32 rounded-xs border border-line bg-white lg:max-h-52"
        />
      )}
      <div className="min-w-0 flex-1 space-y-2">
        <p className="font-semibold break-words">
          {progress ? `${progress.docTitle} (file ${progress.docIndex + 1} of ${progress.docTotal})` : 'Starting…'}
        </p>
        <Progress label="Converting" value={progress?.overallPercent ?? 0} />
        <p className="flex justify-between text-sm text-mute tabular-nums">
          <span>
            {progress && (packing ? 'Making the file…' : `Page ${progress.pageIndex} of ${progress.pageTotal}`)}
          </span>
          <span>{progress?.overallPercent ?? 0}%</span>
        </p>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

async function downloadAll(artifacts: GeneratedArtifact[]) {
  const zip = new JSZip();
  uniqueNames(artifacts.map((a) => a.filename)).forEach((name, i) => zip.file(name, artifacts[i].blob));
  triggerDownload(await zip.generateAsync({ type: 'blob' }), 'Ereader-Studio-Bundle.zip');
}

function Finished({ result }: { result: QueueResult }) {
  const { artifacts, failures } = result;
  return (
    <div className="mt-1 space-y-3">
      {failures.map((f) => (
        <Note key={f.documentId} kind="warning">
          “{f.title}” could not be converted. {f.message}
        </Note>
      ))}
      {artifacts.length > 0 && (
        <ul className="grid gap-x-8 lg:grid-cols-[repeat(auto-fit,minmax(24rem,1fr))]">
          {artifacts.map((a) => {
            const text = a.dimensionsLabel === 'Reflowable';
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2">
                <span className="min-w-40 flex-1">
                  <span className="block text-[15px] font-semibold break-words">{a.filename}</span>
                  <span className="block text-[13px] text-mute">
                    {text
                      ? `Text book, ${plural(a.pageCount, 'chapter')}`
                      : `${a.dimensionsLabel} pixels, ${plural(a.pageCount, 'page')}`}
                    , {formatBytes(a.sizeBytes)}
                  </span>
                </span>
                <Button
                  icon={Download}
                  aria-label={`Download ${a.filename}`}
                  onClick={() => triggerDownload(a.blob, a.filename)}
                >
                  Download
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {artifacts.length > 1 && (
        <Button icon={Download} onClick={() => void downloadAll(artifacts)}>
          Download all as one .zip
        </Button>
      )}
    </div>
  );
}
