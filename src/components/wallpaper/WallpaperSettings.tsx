import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  RotateCw,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState } from 'react';
import type { DitheringAlgorithm, OrientationMode, PageRotation } from '../../types/converter';
import {
  DEFAULT_WALLPAPER_TRANSFORM,
  type AlignHorizontal,
  type AlignVertical,
  type BmpEncoding,
  type ScreenColorMode,
  type ToneDepth,
  type WallpaperFileType,
  type WallpaperFit,
  type WallpaperItem,
  type WallpaperSettings as Settings,
  type WallpaperTransform,
} from '../../types/wallpaper';
import { DITHER_OPTIONS } from '../converter/ConverterSettings';
import {
  Button,
  Check,
  Choice,
  Fold,
  Hint,
  SelectField,
  Slider,
  TextButton,
  TextField,
  percent,
  signed,
} from '../ui/controls';
import { Tabs } from '../ui/layout';

type TabId = 'framing' | 'grays' | 'text' | 'file';

interface WallpaperSettingsProps {
  settings: Settings;
  active: WallpaperItem | undefined;
  count: number;
  onChange: (patch: Partial<Settings>) => void;
  onFrame: (
    update: Partial<WallpaperTransform> | ((t: WallpaperTransform) => Partial<WallpaperTransform>)
  ) => void;
  onFrameAll: () => void;
}

export function WallpaperSettings(props: WallpaperSettingsProps) {
  const [tab, setTab] = useState<TabId>('framing');
  return (
    <Tabs<TabId>
      active={tab}
      onChange={setTab}
      tabs={[
        { id: 'framing', label: 'Framing' },
        { id: 'grays', label: 'Grays' },
        { id: 'text', label: 'Text' },
        { id: 'file', label: 'Save as' },
      ]}
    >
      {tab === 'framing' && <FramingGroup {...props} />}
      {tab === 'grays' && <GraysGroup {...props} />}
      {tab === 'text' && <TextGroup {...props} />}
      {tab === 'file' && <FileGroup {...props} />}
    </Tabs>
  );
}

const MOVES: Array<{ icon: LucideIcon; name: string; x: number; y: number }> = [
  { icon: ArrowLeft, name: 'left', x: -1, y: 0 },
  { icon: ArrowRight, name: 'right', x: 1, y: 0 },
  { icon: ArrowUp, name: 'up', x: 0, y: -1 },
  { icon: ArrowDown, name: 'down', x: 0, y: 1 },
];
const MOVE_STEP = 10;

function FramingGroup({ settings, active, count, onChange, onFrame, onFrameAll }: WallpaperSettingsProps) {
  const t = active?.transform;
  const turn = (degrees: number) =>
    onFrame((now) => ({ rotation: ((now.rotation + degrees) % 360) as PageRotation }));
  const background = <Background color={settings.backgroundColor} onChange={(backgroundColor) => onChange({ backgroundColor })} />;

  return (
    <>
      <Choice<WallpaperFit>
        label="Size"
        value={settings.fit}
        onChange={(fit) => onChange({ fit })}
        options={[
          { value: 'fill', label: 'Fill' },
          { value: 'fit', label: 'Whole picture' },
          { value: 'stretch', label: 'Stretch' },
        ]}
      />
      {settings.fit === 'fit' && background}
      <div className="flex gap-2">
        <Button icon={RotateCcw} disabled={!t} onClick={() => turn(270)} className="flex-1">
          Turn left
        </Button>
        <Button icon={RotateCw} disabled={!t} onClick={() => turn(90)} className="flex-1">
          Turn right
        </Button>
      </div>
      <Slider
        label="Zoom"
        value={Math.round((t?.zoom ?? 1) * 100)}
        min={25}
        max={400}
        step={5}
        format={percent}
        disabled={!t}
        onChange={(zoom) => onFrame({ zoom: zoom / 100 })}
      />
      <fieldset disabled={!t}>
        <legend className="mb-1.5 text-sm font-semibold">Move the picture</legend>
        <div className="flex gap-1">
          {MOVES.map(({ icon: Icon, name, x, y }) => (
            <button
              key={name}
              type="button"
              aria-label={`Move ${name}`}
              title={`Move ${name}`}
              onClick={() => onFrame((now) => ({ panX: now.panX + x * MOVE_STEP, panY: now.panY + y * MOVE_STEP }))}
              className="flex h-10 w-11 items-center justify-center rounded-md border border-edge bg-panel enabled:hover:border-chosen enabled:hover:bg-soft disabled:opacity-50"
            >
              <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
            </button>
          ))}
        </div>
        <div className="mt-1.5">
          <Hint>Or drag the picture on the reader. Ctrl and the mouse wheel zoom.</Hint>
        </div>
      </fieldset>
      {t && (
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <TextButton onClick={() => onFrame({ ...DEFAULT_WALLPAPER_TRANSFORM })}>Reset the framing</TextButton>
          {count > 1 && <TextButton onClick={onFrameAll}>Use this framing for all {count}</TextButton>}
        </div>
      )}
      <Fold title="Crop, edges, color behind">
        {t ? (
          (
            [
              ['cropTop', 'Crop the top'],
              ['cropBottom', 'Crop the bottom'],
              ['cropLeft', 'Crop the left side'],
              ['cropRight', 'Crop the right side'],
            ] as const
          ).map(([key, label]) => (
            <Slider
              key={key}
              label={label}
              value={t[key]}
              min={0}
              max={45}
              step={1}
              format={percent}
              onChange={(value) => onFrame({ [key]: value })}
            />
          ))
        ) : (
          <p className="text-sm text-mute">Add a picture to crop it.</p>
        )}
        <Align
          h={settings.alignH}
          v={settings.alignV}
          onChange={(alignH, alignV) => onChange({ alignH, alignV })}
        />
        {settings.fit !== 'fit' && background}
      </Fold>
    </>
  );
}

const BACKGROUNDS = [
  { color: '#FFFFFF', name: 'White' },
  { color: '#E5E7EB', name: 'Light gray' },
  { color: '#F6F4EF', name: 'Paper' },
  { color: '#000000', name: 'Black' },
];

function Background({ color, onChange }: { color: string; onChange: (color: string) => void }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">Color behind the picture</legend>
      <div className="flex items-center gap-2">
        {BACKGROUNDS.map((b) => {
          const on = color.toUpperCase() === b.color;
          return (
            <label key={b.color} title={b.name} className="choice relative">
              <input type="radio" name={name} checked={on} onChange={() => onChange(b.color)} aria-label={b.name} />
              <span
                style={{ backgroundColor: b.color }}
                className={`relative block h-10 w-10 rounded-sm border ${on ? 'border-white ring-3 ring-chosen' : 'border-edge'}`}
              />
            </label>
          );
        })}
        <label className="ml-3 flex items-center gap-2 text-sm">
          Other
          <input
            type="color"
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="h-10 w-11 rounded-sm border border-edge bg-panel p-0.5"
          />
        </label>
      </div>
    </fieldset>
  );
}

const ROWS: AlignVertical[] = ['top', 'center', 'bottom'];
const COLUMNS: AlignHorizontal[] = ['left', 'center', 'right'];

function Align({
  h,
  v,
  onChange,
}: {
  h: AlignHorizontal;
  v: AlignVertical;
  onChange: (h: AlignHorizontal, v: AlignVertical) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">Hold the picture at</legend>
      <div className="grid w-fit grid-cols-3 gap-1">
        {ROWS.flatMap((row) =>
          COLUMNS.map((column) => {
            const on = h === column && v === row;
            const label = row === 'center' && column === 'center' ? 'center' : `${row} ${column}`;
            return (
              <label key={label} title={label} className="choice relative">
                <input
                  type="radio"
                  name={name}
                  aria-label={label}
                  checked={on}
                  onChange={() => onChange(column, row)}
                />
                <span
                  className={`relative block h-9 w-10 rounded-sm border ${on ? 'border-chosen bg-chosen' : 'border-edge bg-panel hover:border-chosen hover:bg-soft'}`}
                />
              </label>
            );
          })
        )}
      </div>
    </fieldset>
  );
}

function GraysGroup({ settings, onChange }: WallpaperSettingsProps) {
  return (
    <>
      <Choice<`${ToneDepth}`>
        label={settings.screenColor === 'color' ? 'Steps per color' : 'Grays'}
        value={`${settings.depth}`}
        onChange={(depth) => onChange({ depth: Number(depth) as ToneDepth })}
        options={[
          { value: '1', label: '2', hint: '1-bit' },
          { value: '2', label: '4', hint: '2-bit' },
          { value: '4', label: '16', hint: '4-bit' },
          { value: '8', label: '256', hint: '8-bit' },
        ]}
      />
      <Check
        label="Keep the original light and dark"
        hint="Turn off to change contrast and brightness."
        checked={settings.keepOriginalTone}
        onChange={(keepOriginalTone) => onChange({ keepOriginalTone })}
      />
      {!settings.keepOriginalTone && (
        <>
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
          <Slider
            label="Middle grays (gamma)"
            value={settings.gamma}
            min={0.4}
            max={2.4}
            step={0.05}
            format={(v) => v.toFixed(2)}
            onChange={(gamma) => onChange({ gamma })}
          />
        </>
      )}
      <Fold title="Dots, white on black, color screen">
        <SelectField<DitheringAlgorithm>
          label="Dots for in-between grays (dithering)"
          value={settings.dithering}
          options={DITHER_OPTIONS}
          onChange={(dithering) => onChange({ dithering })}
        />
        <Check
          label="White on black"
          hint="Swaps light and dark."
          checked={settings.invert}
          onChange={(invert) => onChange({ invert })}
        />
        <Choice<ScreenColorMode>
          label="Screen of the reader"
          value={settings.screenColor}
          onChange={(screenColor) => onChange({ screenColor })}
          options={[
            { value: 'grayscale', label: 'Black and white' },
            { value: 'color', label: 'Color' },
          ]}
        />
      </Fold>
    </>
  );
}

function TextGroup({ settings, onChange }: WallpaperSettingsProps) {
  return (
    <>
      <Check
        label="Write a line of text on the picture"
        checked={settings.overlayEnabled}
        onChange={(overlayEnabled) => onChange({ overlayEnabled })}
      />
      {settings.overlayEnabled && (
        <>
          <TextField
            label="Text"
            placeholder="If found, please call …"
            value={settings.overlayText}
            onChange={(overlayText) => onChange({ overlayText })}
          />
          <Choice<'bottom' | 'top'>
            label="Place"
            value={settings.overlayPosition}
            onChange={(overlayPosition) => onChange({ overlayPosition })}
            options={[
              { value: 'bottom', label: 'Bottom' },
              { value: 'top', label: 'Top' },
            ]}
          />
          <Choice<'light' | 'dark'>
            label="Bar behind the text"
            value={settings.overlayStyle}
            onChange={(overlayStyle) => onChange({ overlayStyle })}
            options={[
              { value: 'light', label: 'White' },
              { value: 'dark', label: 'Black' },
            ]}
          />
        </>
      )}
    </>
  );
}

function FileGroup({ settings, count, onChange }: WallpaperSettingsProps) {
  const prefix = settings.filenamePrefix.trim();
  return (
    <>
      <Choice<OrientationMode>
        label="How the reader is held"
        value={settings.orientation}
        onChange={(orientation) => onChange({ orientation })}
        options={[
          { value: 'portrait', label: 'Upright' },
          { value: 'landscape', label: 'On its side' },
        ]}
      />
      <Choice<WallpaperFileType>
        label="File type"
        value={settings.fileType}
        onChange={(fileType) => onChange({ fileType })}
        options={[
          { value: 'bmp', label: 'BMP', hint: 'Works on most readers' },
          { value: 'png', label: 'PNG', hint: 'Smaller file' },
        ]}
      />
      {settings.fileType === 'bmp' && (
        <Choice<BmpEncoding>
          label="Colors in the BMP"
          value={settings.bmpEncoding}
          onChange={(bmpEncoding) => onChange({ bmpEncoding })}
          options={[
            { value: '24bit', label: '24-bit', hint: 'Usual' },
            { value: '8bit', label: '8-bit', hint: 'Gray' },
            { value: '1bit', label: '1-bit', hint: 'Black, white' },
          ]}
        />
      )}
      {count > 1 && (
        <TextField
          label="Start of the file names"
          placeholder="wallpaper_"
          value={settings.filenamePrefix}
          onChange={(filenamePrefix) => onChange({ filenamePrefix })}
          hint={
            prefix
              ? `${prefix}01.${settings.fileType}, ${prefix}02.${settings.fileType} …`
              : 'Optional. Without it the files keep their own names.'
          }
        />
      )}
    </>
  );
}
