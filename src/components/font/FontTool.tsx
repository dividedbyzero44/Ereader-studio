import { Download, LoaderCircle, Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useFontBuilder, type BuiltPack, type FontBuilderState } from '../../hooks/useFontBuilder';
import { triggerDownload } from '../../lib/download';
import { LANGUAGE_SETS } from '../../lib/fontCharsets';
import { SFONT_EXTENSION } from '../../lib/fontPackEncoder';
import { LARGE_SIZE_BYTES, READER_SIZES, formatBytes } from '../../lib/fontPackLayout';
import { drawFontSample } from '../../lib/fontSample';
import {
  Button,
  Check,
  Choice,
  Fold,
  Hint,
  MainButton,
  Note,
  Progress,
  TextField,
  useKeepFocus,
} from '../ui/controls';
import { Bench, FileButton, SideTitle, Tabs } from '../ui/layout';
import { ArtReader, Start } from '../ui/Start';

const FONT_ACCEPT = '.ttf,.otf,.woff,font/ttf,font/otf,font/woff';

type MiddleView = 'sizes' | 'sample';
type TabId = 'letters' | 'copy';

export function FontTool({ hidden }: { hidden: boolean }) {
  const font = useFontBuilder();
  const { loaded, reading, loadError, building, built, busy } = font;
  const [view, setView] = useState<MiddleView>('sizes');
  const [tab, setTab] = useState<TabId>('letters');

  // A finished pack shows its letters, and how to copy it to the card.
  useEffect(() => {
    setView(built ? 'sample' : 'sizes');
    setTab(built ? 'copy' : 'letters');
  }, [built]);

  const open = (files: File[]) => {
    if (!busy && files[0]) void font.openFont(files[0]);
  };

  return (
    <Bench
      name="Font pack"
      hidden={hidden}
      start={
        !loaded && (
          <Start
            title="Read in your own font, with every letter you need"
            text="Makes a font pack for Skelfih Reader: your font, already drawn at every reading size. The reader has no font work left when you open a book or turn a page."
            button={reading ? 'Reading the font…' : 'Choose a font'}
            hint={
              <>
                TTF, OTF or WOFF. Or drop it anywhere on this page.
                <br />
                It stays on this device.
              </>
            }
            accept={FONT_ACCEPT}
            disabled={reading}
            onFiles={open}
            steps={[
              { title: 'Add a font', text: 'You see how much memory each size needs' },
              { title: 'Pick the letters', text: 'Chinese, Japanese, Korean and more' },
              { title: 'Copy the pack', text: 'One file for the /Fonts folder on the card' },
            ]}
            art={<FontArt />}
          >
            {loadError && (
              <div role="alert">
                <Note kind="warning">
                  {font.fileName}: {loadError}
                </Note>
              </div>
            )}
            <NotNeeded />
          </Start>
        )
      }
      onFiles={open}
      side={
        <>
          <SideTitle>Font</SideTitle>
          {loaded && (
            <div className="space-y-3">
              <p className="text-sm break-words">
                <b>{font.fileName}</b>
                <Hint>{loaded.glyphCount.toLocaleString('en-US')} letter shapes in the file</Hint>
              </p>
              <FileButton small accept={FONT_ACCEPT} disabled={busy} onFiles={open}>
                Choose another font
              </FileButton>
              <TextField
                label="Name on the e-reader"
                value={font.packName}
                maxLength={60}
                disabled={busy}
                onChange={font.rename}
                hint={`File: ${font.outputName}`}
              />
            </div>
          )}
          <div className="mt-4">
            <Fold title="What is a font pack?">
              <p className="text-sm">
                It holds your font already drawn at every reader size, 20 to 44 px, so pages open and turn without
                any font work on the e-reader. It is for Skelfih Reader.
              </p>
            </Fold>
          </div>
        </>
      }
      middle={
        loaded && (
          <>
            <div className="flex on-bench min-h-[52px] flex-wrap items-center gap-x-4 gap-y-1 px-2.5 py-1.5 lg:px-3.5">
              <Choice<MiddleView>
                label="Show"
                hideLabel
                compact
                disabled={!built}
                value={view}
                onChange={setView}
                options={[
                  { value: 'sizes', label: 'Sizes and memory' },
                  { value: 'sample', label: 'Sample text' },
                ]}
              />
              {!built && <span className="text-sm text-mute">Sample text shows after building.</span>}
            </div>
            {/* The sample is 684 px wide and must fit beside the other columns at 1280 px. */}
            <div
              className={`min-h-0 flex-1 bg-panel p-4 text-ink lg:overflow-y-auto ${
                view === 'sample' ? 'lg:px-[5px]' : ''
              }`}
            >
              {view === 'sample' && built ? (
                <FontSample built={built} languages={font.languages} />
              ) : (
                <SizesTable font={font} />
              )}
            </div>
          </>
        )
      }
      settings={
        <Tabs<TabId>
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'letters', label: 'Letters' },
            { id: 'copy', label: 'Copy to the card' },
          ]}
        >
          {tab === 'letters' ? <LettersGroup font={font} /> : <CopySteps fileName={loaded ? font.outputName : null} />}
        </Tabs>
      }
      bar={<BuildBar font={font} building={building} />}
    />
  );
}

function FontArt() {
  return (
    <>
      <div className="art-card top-[6cqw] left-[3cqw] grid h-[34cqw] w-[34cqw] -rotate-9 place-items-center text-[19cqw] leading-none font-bold text-black">
        Aa
      </div>
      <div className="art-card top-[66cqw] left-0 grid h-[34cqw] w-[34cqw] rotate-6 place-items-center text-[19cqw] leading-none text-black">
        字
      </div>
      <div className="art-main">
        <ArtReader>
          <div className="space-y-[2.4cqw] p-[4cqw] leading-[1.35]">
            <p className="text-[9cqw] font-bold">Reading</p>
            <p className="text-[4.6cqw]">The lamp burned low, and still she turned one more page.</p>
            <p lang="ja" className="text-[5.4cqw]">
              もう一ページだけ、と彼女は言った。
            </p>
            <p lang="zh" className="text-[5.4cqw]">
              她说：再读一页就睡。
            </p>
            <p lang="ko" className="text-[5.4cqw]">
              한 쪽만 더 읽고 잘게.
            </p>
          </div>
        </ArtReader>
      </div>
    </>
  );
}

function NotNeeded() {
  return (
    <Note>
      For Russian, Greek, Georgian or Armenian you do not need this tool: copy the .ttf or .otf to <b>/Fonts</b> on
      the card and choose it in <b>Settings → Reading font</b>. Use this tool for Chinese, Japanese, Korean and
      other large sets.
    </Note>
  );
}

function LettersGroup({ font }: { font: FontBuilderState }) {
  return (
    <>
      <div className="flex items-start gap-2.5">
        <Lock aria-hidden="true" className="mx-px mt-0.5 h-[18px] w-[18px] shrink-0" />
        <span>
          Latin, Greek, Cyrillic, Georgian, Armenian
          <Hint>Always included, as far as the font has them. With punctuation, currency and arrows.</Hint>
        </span>
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">
          Add only what you read; each one makes the pack larger
        </legend>
        {LANGUAGE_SETS.map((set) => (
          <Check
            key={set.id}
            label={set.label}
            hint={set.note}
            checked={font.languages.includes(set.id)}
            disabled={font.busy}
            onChange={() => font.toggleLanguage(set.id)}
          />
        ))}
      </fieldset>
      <Fold title="More letters by Unicode number">
        <TextField
          label="Extra Unicode ranges"
          placeholder="U+1F00-1FFF, U+266A"
          value={font.customText}
          disabled={font.busy}
          onChange={font.setCustomText}
          hint="Hex code points or ranges, separated by commas or spaces."
        />
        {font.customErrors.length > 0 && (
          <Note kind="warning">Not understood (ignored): {font.customErrors.join(', ')}</Note>
        )}
      </Fold>
      {font.loaded && <NotNeeded />}
    </>
  );
}

function SizesTable({ font }: { font: FontBuilderState }) {
  const { coverage, analyzing, plans } = font;
  if (!coverage) {
    return (
      <p role="status" className="flex items-center gap-2">
        <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
        Finding letters… {analyzing?.total ? Math.round((analyzing.done / analyzing.total) * 100) : 0}%
      </p>
    );
  }
  const largest = plans.reduce((max, p) => Math.max(max, p.bytes), 0);
  const scale = Math.max(largest, LARGE_SIZE_BYTES);
  return (
    <div className="space-y-4">
      {largest > LARGE_SIZE_BYTES && (
        <Note kind="warning">
          Sizes over {formatBytes(LARGE_SIZE_BYTES)} leave the e-reader little memory: pages turn more slowly, and a
          size that is much larger does not open. The e-reader then says so and uses its built-in font. Pick fewer
          characters or read at a smaller size.
        </Note>
      )}
      <table className="w-full border-collapse text-sm tabular-nums [&_td]:border-t [&_td]:border-line [&_td]:py-1.5 [&_td]:pr-3 [&_th]:py-1.5 [&_th]:pr-3 [&_th]:text-left">
        <thead className="text-[13px] text-mute *:*:font-normal">
          <tr>
            <th>Size</th>
            <th className="max-sm:hidden">Line height</th>
            <th>Letters</th>
            <th className="w-1/2">Memory on the e-reader</th>
          </tr>
        </thead>
        <tbody>
          {plans.map((p) => {
            const large = p.bytes > LARGE_SIZE_BYTES;
            return (
              <tr key={p.px}>
                <th scope="row" className="border-t border-line font-semibold whitespace-nowrap">
                  {p.px} px
                  {p.px === 30 && <span className="font-normal text-mute max-sm:sr-only"> usual</span>}
                </th>
                <td className="max-sm:hidden">{p.metrics.lineHeight} px</td>
                <td>{p.letters.toLocaleString('en-US')}</td>
                <td className={large ? 'text-bad' : ''}>
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <span aria-hidden="true" className="h-2.5 flex-1 overflow-hidden rounded-xs bg-hover">
                      <span
                        className={`block h-full rounded-xs ${large ? 'bg-bad' : 'bg-chosen'}`}
                        style={{ width: `${(p.bytes / scale) * 100}%` }}
                      />
                    </span>
                    <span className="w-24">
                      {formatBytes(p.bytes)}
                      {large && <b> large</b>}
                    </span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="space-y-2 text-sm text-mute">
        {coverage.missing > 0 && (
          <p>
            {coverage.missing.toLocaleString('en-US')} wanted letters are not in this font. The e-reader draws
            missing Latin, Greek and symbols with its built-in font; other letters need a font that has them.
          </p>
        )}
        {font.missingVietnamese > 0 && (
          <p>
            This font lacks {font.missingVietnamese} Vietnamese letters. Vietnamese text then needs the Vietnamese
            language pack on the e-reader.
          </p>
        )}
        {font.oversized > 0 && (
          <p>{font.oversized} very large letters (over 255 px) are left out at the largest size.</p>
        )}
      </div>
    </div>
  );
}

function FontSample({ built, languages }: { built: BuiltPack; languages: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [px, setPx] = useState(30);
  useEffect(() => {
    const size = built.sizes.find((s) => s.px === px) ?? built.sizes[0];
    if (canvas.current) drawFontSample(canvas.current, built.pack, size, languages);
  }, [built, px, languages]);
  return (
    <div className="mx-auto max-w-[686px] space-y-3">
      <Choice
        label="Reading size, px"
        compact
        wrap
        value={String(px)}
        onChange={(v) => setPx(Number(v))}
        options={built.sizes.map((s) => ({ value: String(s.px), label: String(s.px) }))}
      />
      <div
        tabIndex={0}
        role="region"
        aria-label="Sample text"
        className="overflow-auto rounded-xs border border-line bg-white"
      >
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Sample text at ${px} px`}
          className="pixelated block max-w-none"
        />
      </div>
      <p className="text-sm text-mute">
        The pack’s own pixels at 16 gray levels, shown 1:1 like the e-reader screen. Light boxes are letters this
        font does not have.
      </p>
    </div>
  );
}

function CopySteps({ fileName }: { fileName: string | null }) {
  if (!fileName) return <p className="text-sm text-mute">Choose a font first.</p>;
  return (
    <ol className="list-decimal space-y-2.5 pl-5">
      <li>
        Download the pack and copy <b className="break-words">{fileName}</b> to the microSD card, into <b>/Fonts</b>{' '}
        (or the card’s top folder).
      </li>
      <li>
        On the e-reader: <b>Settings → Reading font</b>, and pick{' '}
        <b className="break-words">{fileName.slice(0, -SFONT_EXTENSION.length)}</b> (marked PACK). You can also tap
        the file in Files.
      </li>
      <li>
        The .ttf itself is not needed on the card for this pack. Every reader size is inside the one file.
      </li>
    </ol>
  );
}

function BuildBar({ font, building }: { font: FontBuilderState; building: FontBuilderState['building'] }) {
  const { coverage, built, buildError, totalBytes } = font;
  const bar = useKeepFocus<HTMLDivElement>(building !== null);
  return (
    <div ref={bar} className="flex min-h-[62px] flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2 lg:gap-5">
      <div role="status" className="min-w-28 flex-1 text-[13px] leading-snug lg:text-sm">
        {building ? (
          <div className="max-w-md space-y-1.5">
            <p className="flex justify-between">
              <b>
                Drawing {READER_SIZES[building.sizeIndex]} px ({building.sizeIndex + 1} of {READER_SIZES.length})
              </b>
              <span aria-hidden="true">{Math.round(font.buildPercent)}%</span>
            </p>
            <Progress label="Building the font pack" value={font.buildPercent} />
          </div>
        ) : (
          <>
            <b className="lg:text-[15px]">
              {coverage
                ? `${coverage.glyphs.length.toLocaleString('en-US')} of ${font.wanted.toLocaleString('en-US')} wanted letters are in this font`
                : font.loaded
                  ? 'Finding letters…'
                  : 'No font yet'}
            </b>
            <br />
            {buildError ? (
              <span className="text-bad">{buildError}</span>
            ) : coverage ? (
              `${READER_SIZES.length} sizes, file size ${formatBytes(totalBytes)}`
            ) : (
              `${READER_SIZES.length} reader sizes, 20 to 44 px`
            )}
          </>
        )}
      </div>
      {building ? (
        <Button onClick={font.stop} className="min-w-36">
          Cancel
        </Button>
      ) : built ? (
        <MainButton
          icon={Download}
          title={`Download ${built.fileName}`}
          onClick={() =>
            triggerDownload(new Blob([built.bytes], { type: 'application/octet-stream' }), built.fileName)
          }
          className="min-w-36 lg:min-w-60"
        >
          <span className="min-w-0 break-words">
            Download <span className="max-lg:sr-only">{built.fileName} </span>({formatBytes(built.bytes.length)})
          </span>
        </MainButton>
      ) : (
        <MainButton disabled={!font.canBuild} onClick={() => void font.build()} className="min-w-36 lg:min-w-60">
          Build font pack
        </MainButton>
      )}
    </div>
  );
}
