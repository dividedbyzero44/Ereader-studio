import {
  ArrowLeft,
  ArrowRight,
  Columns2,
  LayoutGrid,
  LoaderCircle,
  MoveHorizontal,
  RectangleVertical,
  Scaling,
  Smartphone,
} from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { resolveDeviceDimensions } from '../../constants/devices';
import comicCover from '../../assets/comic-cover.webp';
import comicPage from '../../assets/comic-page.webp';
import comicReader from '../../assets/comic-reader.webp';
import { useDocuments, type PageActions } from '../../hooks/useDocuments';
import type { QueueResult } from '../../lib/conversionQueue';
import { DOCUMENT_ACCEPT } from '../../lib/fileIntake';
import { outputCount, plural } from '../../lib/pageCounts';
import { isTextBook } from '../../lib/readerRules';
import type { ConversionSettings, PageItem, QueuedDocument } from '../../types/converter';
import type { ReaderChoice } from '../../types/reader';
import { CustomScreen } from '../ReaderPicker';
import { hasRoomForFrame } from '../ReaderStage';
import { Choice, IconButton, Note, TextButton, ToolToggle } from '../ui/controls';
import { Bench, EmptyMiddle } from '../ui/layout';
import { ArtReader, Start } from '../ui/Start';
import { ConverterSettings } from './ConverterSettings';
import { FileList } from './FileList';
import { JobBar } from './JobBar';
import { ChapterList, PageGrid, PagePicker } from './PageGrid';
import { PageStrip } from './PageStrip';
import { PageView, type PageViewOptions } from './PageView';

type MiddleView = 'one' | 'all';

interface ConverterToolProps {
  hidden: boolean;
  settings: ConversionSettings;
  reader: ReaderChoice;
  onChange: (patch: Partial<ConversionSettings>) => void;
  onReaderChange: (reader: ReaderChoice) => void;
  onReset: () => void;
}

/**
 * The same object as long as only tones and formats change, so lists of many pages
 * do not redraw while a slider moves.
 */
function useCutSettings(settings: ConversionSettings): ConversionSettings {
  const last = useRef(settings);
  const keys = [
    'deviceId',
    'customWidth',
    'customHeight',
    'orientation',
    'landscapeRotation',
    'keepCoverPortrait',
    'readingDirection',
    'splitMode',
    'splitOverlapPercent',
    'splitWidePages',
    'wideAspectThreshold',
    'includeFullSpread',
    'webtoonMode',
    'outputFormats',
    'preserveXtcLossless',
  ] as const;
  if (keys.some((k) => last.current[k] !== settings[k])) last.current = settings;
  return last.current;
}

export function ConverterTool({
  hidden,
  settings,
  reader,
  onChange,
  onReaderChange,
  onReset,
}: ConverterToolProps) {
  const { documents, activeDoc, page, addFiles, remove, open, updateDetails, actions } = useDocuments();
  const [view, setView] = useState<MiddleView>('one');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<QueueResult | null>(null);
  const cutSettings = useCutSettings(settings);

  const showPage = useCallback(
    (pageId: string) => {
      actions.show(pageId);
      setView('one');
    },
    [actions]
  );
  const gridActions = useMemo<PageActions>(() => ({ ...actions, show: showPage }), [actions, showPage]);
  const add = useCallback((files: File[]) => void addFiles(files), [addFiles]);

  const ready = activeDoc && activeDoc.pages.length > 0;
  const text = ready && isTextBook(activeDoc);
  const showsPage = !!ready && !text && view === 'one';

  return (
    <Bench
      name="Convert files"
      hidden={hidden}
      keepBar={result !== null}
      start={
        !activeDoc && (
          <Start
            title="Get your comics and books onto your e‑reader"
            text="Turns PDF, CBZ and EPUB into pages that fit your screen exactly."
            button="Choose files"
            hint={
              <>
                or drop them anywhere on this page.
                <br />
                They stay on this device; nothing is uploaded.
              </>
            }
            accept={DOCUMENT_ACCEPT}
            multiple
            onFiles={add}
            steps={[
              { title: 'Add a file', text: 'PDF, CBZ, ZIP, EPUB, XTC, XTCH or pictures' },
              { title: 'Check the pages', text: 'The original and the result side by side' },
              { title: 'Copy it to your reader', text: 'One file, ready to read' },
            ]}
            art={<ComicArt />}
          >
            {reader.deviceId === 'custom' && <CustomScreen wide reader={reader} onChange={onReaderChange} />}
          </Start>
        )
      }
      pinned={showsPage}
      onFiles={add}
      side={
        <>
          <CustomScreen reader={reader} onChange={onReaderChange} />
          <FileList
            documents={documents}
            activeId={activeDoc?.id}
            settings={cutSettings}
            locked={running}
            onAdd={add}
            onOpen={open}
            onRemove={remove}
          />
          {ready && !text && (
            <PageStrip
              pages={activeDoc.pages}
              activePageId={page?.id}
              onShow={showPage}
              repeated={view === 'all'}
            />
          )}
        </>
      }
      middle={
        !activeDoc ? null : !ready ? (
          <NotReady doc={activeDoc} />
        ) : text ? (
          <div className="min-h-0 flex-1 bg-panel p-4 text-ink lg:overflow-y-auto">
            <Note>
              A text book keeps its own letters and layout. You can change its title, its reading direction, and
              which chapters it has, in which order.
            </Note>
            {settings.readingDirection === 'rtl' && (
              <div className="mt-2">
                <Note kind="warning">
                  This book will open from right to left, like manga.{' '}
                  <TextButton onClick={() => onChange({ readingDirection: 'ltr' })}>Read left to right</TextButton>
                </Note>
              </div>
            )}
            <h2 className="mt-4 mb-3 text-lg font-bold">
              {activeDoc.pages.filter((p) => p.included).length} of {plural(activeDoc.pages.length, 'chapter')} kept
            </h2>
            <PagePicker count={activeDoc.pages.length} unit="chapter" actions={actions} />
            <ChapterList pages={activeDoc.pages} actions={actions} />
          </div>
        ) : (
          <PageTable
            doc={activeDoc}
            page={page!}
            view={view}
            onViewChange={setView}
            settings={settings}
            cutSettings={cutSettings}
            actions={gridActions}
          />
        )
      }
      settings={
        <ConverterSettings
          settings={settings}
          reader={reader}
          documents={documents}
          activeDoc={activeDoc}
          onChange={onChange}
          onReaderChange={onReaderChange}
          onDetailsChange={updateDetails}
          onReset={onReset}
        />
      }
      bar={
        <JobBar
          documents={documents}
          settings={settings}
          running={running}
          onRunningChange={setRunning}
          result={result}
          onResultChange={setResult}
        />
      }
    />
  );
}

function ComicArt() {
  return (
    <>
      <div className="art-card top-0 left-[4cqw] w-[31cqw] -rotate-9">
        <img src={comicCover} alt="" />
      </div>
      <div className="art-card top-[62cqw] left-0 w-[31cqw] rotate-6">
        <img src={comicPage} alt="" />
      </div>
      <div className="art-main">
        <ArtReader>
          <img src={comicReader} alt="" />
          <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-chosen outline-1 outline-white">
            <MoveHorizontal className="absolute top-[45%] left-1/2 h-8 w-8 -translate-1/2 rounded-full bg-chosen p-1.5 text-chosen-ink outline-2 outline-white" />
          </span>
          <span className="absolute top-2 left-2 rounded-xs bg-black px-1.5 py-0.5 text-xs font-semibold text-white">
            Original
          </span>
          <span className="absolute top-2 right-2 rounded-xs bg-black px-1.5 py-0.5 text-xs font-semibold text-white">
            Reader
          </span>
        </ArtReader>
      </div>
    </>
  );
}

function NotReady({ doc }: { doc: QueuedDocument }) {
  return (
    <EmptyMiddle>
      {doc.status === 'error' ? (
        <div className="max-w-lg rounded-xl bg-panel p-6 text-ink">
          <h2 className="mb-1 text-lg font-bold break-words">“{doc.title}” cannot be used</h2>
          <p>{doc.error}</p>
          <p className="mt-2 text-sm text-mute">
            It is left out. Other files are not affected: choose one on the list, or add another.
          </p>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-lg">
          <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" />
          {doc.loaded ? `Reading page ${doc.loaded.done} of ${doc.loaded.total}` : 'Reading the file…'}
        </p>
      )}
    </EmptyMiddle>
  );
}

interface PageTableProps {
  doc: QueuedDocument;
  page: PageItem;
  view: MiddleView;
  onViewChange: (view: MiddleView) => void;
  settings: ConversionSettings;
  cutSettings: ConversionSettings;
  actions: PageActions;
}

/** One page to look at closely, or all pages to arrange. */
function PageTable({
  doc,
  page,
  view,
  onViewChange,
  settings,
  cutSettings,
  actions,
}: PageTableProps) {
  const [options, setOptions] = useState<PageViewOptions>(() => ({
    compare: true,
    realSize: false,
    framed: hasRoomForFrame(),
  }));
  const set = (patch: Partial<PageViewOptions>) => setOptions((prev) => ({ ...prev, ...patch }));
  const index = doc.pages.findIndex((p) => p.id === page.id);
  const device = resolveDeviceDimensions(cutSettings);
  const kept = doc.pages.filter((p) => p.included).length;

  return (
    <>
      <div className="flex on-bench min-h-[52px] items-center gap-2 px-2.5 py-1.5 lg:gap-4 lg:px-3.5">
        <Choice<MiddleView>
          label="Show"
          hideLabel
          compact
          value={view}
          onChange={onViewChange}
          options={[
            { value: 'one', label: <ViewName icon={RectangleVertical} name="One page" /> },
            { value: 'all', label: <ViewName icon={LayoutGrid} name="All pages" /> },
          ]}
        />
        {view === 'one' ? (
          <>
            <div className="flex items-center text-sm font-semibold whitespace-nowrap">
              <IconButton
                icon={ArrowLeft}
                label="Page before"
                disabled={index <= 0}
                onClick={() => actions.show(doc.pages[index - 1].id)}
              />
              <span>
                <span className="sr-only">Page </span>
                {index + 1}
                <span className="max-lg:sr-only"> of {doc.pages.length}</span>
              </span>
              <IconButton
                icon={ArrowRight}
                label="Next page"
                disabled={index >= doc.pages.length - 1}
                onClick={() => actions.show(doc.pages[index + 1].id)}
              />
            </div>
            <div className="ml-auto flex gap-1.5">
              <ToolToggle
                icon={Columns2}
                label="Compare"
                on={options.compare}
                onChange={(compare) => set({ compare })}
              />
              <ToolToggle
                icon={Scaling}
                label="Real size"
                on={options.realSize}
                onChange={(realSize) => set({ realSize })}
              />
              <ToolToggle
                icon={Smartphone}
                label="Frame"
                on={options.framed}
                onChange={(framed) => set({ framed })}
              />
            </div>
          </>
        ) : (
          <p className="text-sm font-semibold">
            {kept} of {plural(doc.pages.length, 'page')} kept, {outputCount(doc, cutSettings)} on the reader
          </p>
        )}
      </div>
      {view === 'one' ? (
        <PageView document={doc} page={page} settings={settings} view={options} />
      ) : (
        <PageGrid
          pages={doc.pages}
          activePageId={page.id}
          settings={cutSettings}
          uprightRatio={device.portraitWidth / device.portraitHeight}
          actions={actions}
        />
      )}
    </>
  );
}

function ViewName({ icon: Icon, name }: { icon: typeof LayoutGrid; name: string }) {
  return (
    <span className="flex h-5 items-center justify-center">
      <Icon aria-hidden="true" className="h-[18px] w-[18px] lg:hidden" />
      <span className="max-lg:sr-only">{name}</span>
    </span>
  );
}
