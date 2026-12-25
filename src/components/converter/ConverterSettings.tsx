import { useState } from 'react';
import { resolveDeviceDimensions } from '../../constants/devices';
import type { BookDetails } from '../../hooks/useDocuments';
import { getTargetFrameDimensions } from '../../lib/pageSplitter';
import {
  METALIO_ID,
  formatProblem,
  isExactCopy,
  isTextBook,
  textBooksLeftOut,
} from '../../lib/readerRules';
import type {
  ConversionSettings,
  DitheringAlgorithm,
  EpubComicProfile,
  EpubImageFormat,
  FitMode,
  LandscapeRotation,
  OrientationMode,
  OutputBitDepth,
  PadColor,
  QueuedDocument,
  ReadingDirection,
  SplitMode,
} from '../../types/converter';
import type { MetalioFirmware, ReaderChoice } from '../../types/reader';
import {
  Check,
  Choice,
  Fold,
  Note,
  SelectField,
  Slider,
  TextButton,
  TextField,
  ToggleBox,
  percent,
  signed,
} from '../ui/controls';
import { Tabs } from '../ui/layout';

export const DITHER_OPTIONS: Array<{ value: DitheringAlgorithm; label: string }> = [
  { value: 'atkinson', label: 'Atkinson: clean lines, best for comics' },
  { value: 'floyd-steinberg', label: 'Floyd-Steinberg: smooth, best for photos' },
  { value: 'sierra-lite', label: 'Sierra Lite: quick and even' },
  { value: 'ordered', label: 'Ordered: a regular dot pattern' },
  { value: 'none', label: 'None: hard edges' },
];

type TabId = 'format' | 'pages' | 'picture' | 'details';

interface ConverterSettingsProps {
  settings: ConversionSettings;
  reader: ReaderChoice;
  documents: QueuedDocument[];
  activeDoc: QueuedDocument | undefined;
  onChange: (patch: Partial<ConversionSettings>) => void;
  onReaderChange: (reader: ReaderChoice) => void;
  onDetailsChange: (id: string, details: Partial<BookDetails>) => void;
  onReset: () => void;
}

type GroupProps = Pick<ConverterSettingsProps, 'settings' | 'onChange'>;

export function ConverterSettings(props: ConverterSettingsProps) {
  const [tab, setTab] = useState<TabId>('format');
  return (
    <Tabs<TabId>
      active={tab}
      onChange={setTab}
      tabs={[
        { id: 'format', label: 'Save as' },
        { id: 'pages', label: 'Pages' },
        { id: 'picture', label: 'Picture' },
        { id: 'details', label: 'Title' },
      ]}
    >
      {tab === 'format' && <FormatGroup {...props} />}
      {tab === 'pages' && <PagesGroup {...props} />}
      {tab === 'picture' && <PictureGroup {...props} />}
      {tab === 'details' && <DetailsGroup {...props} />}
      <div className="border-t border-line pt-3">
        <TextButton onClick={props.onReset}>Reset all settings</TextButton>
      </div>
    </Tabs>
  );
}

function FormatGroup({ settings, reader, documents, onChange, onReaderChange }: ConverterSettingsProps) {
  const { epub, xtc } = settings.outputFormats;
  const frame = getTargetFrameDimensions(settings, false);
  const device = resolveDeviceDimensions(settings);
  const problem = formatProblem(reader, settings);
  const leftOut = textBooksLeftOut(documents, settings);
  const hasXtcFile = documents.some((d) => d.type === 'xtc' || d.type === 'xtch');
  const extension = settings.xtcBitDepth === '2bit' ? '.xtch' : '.xtc';
  const gray = settings.epubApplyDithering && settings.epubComicProfile !== 'full-color';

  return (
    <>
      {reader.deviceId === METALIO_ID && (
        <Choice<MetalioFirmware>
          label="Firmware on your Metalio"
          stacked
          value={reader.firmware}
          onChange={(firmware) => onReaderChange({ ...reader, firmware })}
          options={[
            {
              value: 'skelfih',
              label: 'Skelfih Reader',
              hint: 'Opens EPUB and shows it pixel for pixel, in 16 grays. It cannot open .xtch.',
            },
            {
              value: 'stock',
              label: 'Stock firmware',
              hint: 'The one the reader came with. It opens .xtch, in 4 grays.',
            },
          ]}
        />
      )}

      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-semibold">File type</legend>
        <ToggleBox
          label="EPUB"
          hint="For almost every reader."
          checked={epub}
          onChange={(on) => onChange({ outputFormats: { epub: on, xtc } })}
        />
        <ToggleBox
          label={extension}
          hint="For Xteink, and Metalio with stock firmware."
          checked={xtc}
          onChange={(on) => onChange({ outputFormats: { epub, xtc: on } })}
        />
      </fieldset>

      {!epub && !xtc && <Note kind="warning">Choose at least one file type.</Note>}
      {problem && (
        <Note kind="warning">
          {problem}{' '}
          <TextButton onClick={() => onChange({ outputFormats: { epub: true, xtc: false } })}>
            Use EPUB only
          </TextButton>
        </Note>
      )}
      {xtc && leftOut.length > 0 && (
        <Note kind="warning">
          {leftOut.length === 1 ? `“${leftOut[0].title}” is a text book.` : `${leftOut.length} files are text books.`}{' '}
          Text books can only be saved as EPUB, so {leftOut.length === 1 ? 'it is' : 'they are'} left out.{' '}
          <TextButton onClick={() => onChange({ outputFormats: { epub: true, xtc } })}>Also save EPUB</TextButton>
        </Note>
      )}

      {epub && (
        <SelectField<EpubComicProfile>
          label="Pictures in the EPUB"
          value={settings.epubApplyDithering ? settings.epubComicProfile : 'full-color'}
          onChange={(epubComicProfile) =>
            onChange({ epubComicProfile, epubApplyDithering: epubComicProfile !== 'full-color' })
          }
          options={[
            { value: 'eink-16gray', label: '16 grays, usual for e-ink' },
            { value: 'eink-4gray', label: '4 grays, smaller file' },
            { value: 'eink-1bit', label: 'Black and white, smallest file' },
            { value: 'full-color', label: 'Full color' },
          ]}
        />
      )}
      {xtc && (
        <Choice<OutputBitDepth>
          label={`Grays in the ${extension} file`}
          value={settings.xtcBitDepth}
          onChange={(xtcBitDepth) => onChange({ xtcBitDepth })}
          options={[
            { value: '2bit', label: '4 grays', hint: '.xtch' },
            { value: '1bit', label: 'Black and white', hint: '.xtc' },
          ]}
        />
      )}
      {hasXtcFile && epub && !xtc && (
        <Check
          label="Copy .xtc and .xtch pages exactly"
          hint="The same pixels and size as in the original. Turn off to fit them to your reader."
          checked={settings.preserveXtcLossless}
          onChange={(preserveXtcLossless) => onChange({ preserveXtcLossless })}
        />
      )}

      <Fold title="More about the file">
        {epub && (
          <>
            <Choice<EpubImageFormat>
              label="Picture format in the EPUB"
              value={settings.epubImageFormat}
              onChange={(epubImageFormat) => onChange({ epubImageFormat })}
              options={[
                { value: 'png', label: 'PNG', hint: gray ? 'Small and exact' : 'Exact' },
                { value: 'jpeg', label: 'JPEG', hint: 'Not exact' },
              ]}
            />
            {settings.epubImageFormat === 'jpeg' && (
              <Slider
                label="JPEG quality"
                value={Math.round(settings.epubJpegQuality * 100)}
                min={60}
                max={100}
                step={5}
                format={percent}
                onChange={(q) => onChange({ epubJpegQuality: q / 100 })}
              />
            )}
          </>
        )}
        <p className="text-sm text-mute">
          Each page is saved with {frame.outputWidth}×{frame.outputHeight} pixels, the exact size of the
          screen
          {frame.postRotation !== 0 && `, turned from ${frame.logicalWidth}×${frame.logicalHeight}`}. Screen:{' '}
          {device.preset.panelInfo}, {device.ppi} pixels per inch.
        </p>
        <Check
          label="Show the pages while converting"
          checked={settings.showLivePreview}
          onChange={(showLivePreview) => onChange({ showLivePreview })}
        />
      </Fold>
    </>
  );
}

const DIRECTIONS = [
  { value: 'rtl', label: 'Right to left', hint: 'Manga' },
  { value: 'ltr', label: 'Left to right', hint: 'Western books' },
] as const;

function PagesGroup({ settings, activeDoc, onChange }: ConverterSettingsProps) {
  const direction = (
    <Choice<ReadingDirection>
      label="Reading direction"
      value={settings.readingDirection}
      onChange={(readingDirection) => onChange({ readingDirection })}
      options={DIRECTIONS}
    />
  );
  if (activeDoc && isTextBook(activeDoc)) {
    return (
      <>
        {direction}
        <Note>The open file is a text book. It keeps its own letters and layout; only the direction applies.</Note>
      </>
    );
  }
  return (
    <>
      <Choice<OrientationMode>
        label="How you hold the reader"
        value={settings.orientation}
        onChange={(orientation) => onChange({ orientation })}
        options={[
          { value: 'portrait', label: 'Upright' },
          { value: 'landscape', label: 'On its side' },
        ]}
      />
      {settings.orientation === 'landscape' && <SidewaysSettings settings={settings} onChange={onChange} />}
      {direction}
      <div>
        <Check
          label="Split double pages"
          hint={`A wide page becomes two pages, read ${
            settings.readingDirection === 'rtl' ? 'right to left' : 'left to right'
          }.`}
          checked={settings.splitWidePages}
          onChange={(splitWidePages) => onChange({ splitWidePages })}
        />
        {settings.splitWidePages && (
          <Check
            indent
            label="Also keep the whole double page"
            checked={settings.includeFullSpread}
            onChange={(includeFullSpread) => onChange({ includeFullSpread })}
          />
        )}
      </div>
      <Fold title="More page settings" hint="Larger text, webtoons, empty space">
        <Choice<SplitMode>
          label="Cut every page, for larger text"
          value={settings.splitMode}
          onChange={(splitMode) => onChange({ splitMode })}
          options={[
            { value: 'none', label: 'No' },
            { value: 'half', label: 'In 2 parts' },
            { value: 'thirds', label: 'In 3 parts' },
          ]}
        />
        {settings.splitMode !== 'none' && (
          <Slider
            label="Overlap between the parts"
            value={settings.splitOverlapPercent}
            min={0}
            max={30}
            step={2}
            format={percent}
            onChange={(splitOverlapPercent) => onChange({ splitOverlapPercent })}
          />
        )}
        <Check
          label="Webtoon or long strip"
          hint="Cuts very tall pictures into pages as high as the screen."
          checked={settings.webtoonMode}
          onChange={(webtoonMode) => onChange({ webtoonMode })}
        />
        <Choice<FitMode>
          label="Fit on the screen"
          value={settings.fitMode}
          onChange={(fitMode) => onChange({ fitMode })}
          options={[
            { value: 'contain', label: 'Whole page' },
            { value: 'cover', label: 'Fill the screen', hint: 'May cut the edges' },
          ]}
        />
        <Choice<PadColor>
          label="Empty space around the page"
          value={settings.padColor}
          onChange={(padColor) => onChange({ padColor })}
          options={[
            { value: 'white', label: 'White' },
            { value: 'black', label: 'Black' },
          ]}
        />
      </Fold>
    </>
  );
}

function SidewaysSettings({ settings, onChange }: GroupProps) {
  const d = resolveDeviceDimensions(settings);
  const upright = `Saved as ${d.portraitWidth}×${d.portraitHeight}`;
  return (
    <>
      <Choice<LandscapeRotation>
        label="Turn the pages in the file"
        stacked
        value={settings.landscapeRotation}
        onChange={(landscapeRotation) => onChange({ landscapeRotation })}
        options={[
          { value: 'cw90', label: 'Clockwise', hint: upright },
          { value: 'ccw90', label: 'Counter-clockwise', hint: upright },
          { value: 'none', label: 'Do not turn', hint: `Saved as ${d.landscapeWidth}×${d.landscapeHeight}` },
        ]}
      />
      <Check
        label="Keep the cover upright"
        checked={settings.keepCoverPortrait}
        onChange={(keepCoverPortrait) => onChange({ keepCoverPortrait })}
      />
    </>
  );
}

function PictureGroup({ settings, activeDoc, onChange }: ConverterSettingsProps) {
  if (activeDoc && isTextBook(activeDoc)) {
    return <Note>The open file is a text book, so there is no picture to change.</Note>;
  }
  if (activeDoc && isExactCopy(activeDoc, settings)) {
    return (
      <Note>
        The pages of the open file are copied exactly, so nothing here changes them. To change them, go to
        “Save as” and turn off “Copy .xtc and .xtch pages exactly”.
      </Note>
    );
  }
  return (
    <>
      {settings.outputFormats.epub && !settings.epubApplyDithering && !settings.outputFormats.xtc && (
        <Note>Full color pages keep their own tones. Only the margins are cut.</Note>
      )}
      <Slider
        label="Contrast"
        value={settings.contrast}
        min={-100}
        max={100}
        step={2}
        format={signed}
        onChange={(contrast) => onChange({ contrast })}
      />
      <Slider
        label="Brightness"
        value={settings.brightness}
        min={-50}
        max={50}
        step={2}
        format={signed}
        onChange={(brightness) => onChange({ brightness })}
      />
      <div>
        <Check
          label="Clean the paper"
          hint="Makes gray or yellow paper white and blacks darker."
          checked={settings.autoLevels}
          onChange={(autoLevels) => onChange({ autoLevels })}
        />
        <Check
          label="Cut off empty margins"
          checked={settings.autoCrop}
          onChange={(autoCrop) => onChange({ autoCrop })}
        />
      </div>
      <Fold title="Fine tuning" hint="Sharpness, middle grays, dots">
        <Slider
          label="Sharpen lines"
          value={settings.sharpen}
          min={0}
          max={100}
          step={5}
          format={percent}
          onChange={(sharpen) => onChange({ sharpen })}
        />
        <Slider
          label="Middle grays (gamma)"
          value={settings.gamma}
          min={0.4}
          max={2.4}
          step={0.05}
          format={(v) => v.toFixed(2)}
          onChange={(gamma) => onChange({ gamma })}
        />
        <SelectField<DitheringAlgorithm>
          label="Dots for in-between grays (dithering)"
          value={settings.dithering}
          options={DITHER_OPTIONS}
          onChange={(dithering) => onChange({ dithering })}
        />
        {settings.autoCrop && (
          <Slider
            label="How much counts as an empty margin"
            value={settings.autoCropThreshold}
            min={5}
            max={60}
            step={1}
            onChange={(autoCropThreshold) => onChange({ autoCropThreshold })}
          />
        )}
        <Check
          label="White on black"
          hint="Swaps black and white."
          checked={settings.invert}
          onChange={(invert) => onChange({ invert })}
        />
      </Fold>
    </>
  );
}

function DetailsGroup({ activeDoc, onDetailsChange }: ConverterSettingsProps) {
  if (!activeDoc || activeDoc.pages.length === 0) {
    return <p className="text-sm text-mute">Add a file first.</p>;
  }
  const change = (details: Partial<BookDetails>) => onDetailsChange(activeDoc.id, details);
  return (
    <>
      <TextField label="Title" value={activeDoc.title} onChange={(title) => change({ title })} />
      <TextField
        label="Author"
        placeholder="Optional"
        value={activeDoc.author}
        onChange={(author) => change({ author })}
      />
      <p className="text-sm text-mute">
        Saved inside the new file; the title is also its name. Your own file does not change.
      </p>
      <Fold title="More details">
        <TextField
          label="Publisher"
          placeholder="Ereader Studio"
          value={activeDoc.publisher}
          onChange={(publisher) => change({ publisher })}
        />
        <TextField
          label="Language"
          placeholder="en-US"
          value={activeDoc.language}
          onChange={(language) => change({ language })}
        />
      </Fold>
    </>
  );
}
