import JSZip from 'jszip';
import { Download, FileText, Scaling, Smartphone, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import harbor from '../../assets/harbor.webp';
import harborReader from '../../assets/harbor-reader.webp';
import { DEVICE_PRESETS } from '../../constants/devices';
import { PICTURE_ACCEPT, loadPicture, useWallpapers } from '../../hooks/useWallpapers';
import { triggerDownload } from '../../lib/download';
import { plural } from '../../lib/pageCounts';
import { exportWallpaperBlob, renderWallpaperCanvas } from '../../lib/wallpaperProcessor';
import type { ReaderChoice } from '../../types/reader';
import {
  DEFAULT_WALLPAPER_SETTINGS,
  type WallpaperItem,
  type WallpaperSettings as Settings,
} from '../../types/wallpaper';
import { CustomScreen } from '../ReaderPicker';
import { hasRoomForFrame } from '../ReaderStage';
import {
  IconButton,
  MainButton,
  Note,
  Progress,
  TextButton,
  ToolToggle,
  useKeepFocus,
} from '../ui/controls';
import { Bench, FileButton, SideTitle } from '../ui/layout';
import { ArtReader, Start } from '../ui/Start';
import { WallpaperSettings } from './WallpaperSettings';
import { WallpaperStage } from './WallpaperStage';

function screenOf(reader: ReaderChoice, orientation: Settings['orientation']) {
  const preset = DEVICE_PRESETS.find((d) => d.id === reader.deviceId) ?? DEVICE_PRESETS[0];
  const width = preset.isCustom ? reader.customWidth : preset.portraitWidth;
  const height = preset.isCustom ? reader.customHeight : preset.portraitHeight;
  return orientation === 'portrait'
    ? { screenWidth: width, screenHeight: height }
    : { screenWidth: height, screenHeight: width };
}

const stem = (name: string) => name.replace(/\.[^.]+$/, '') || 'wallpaper';

interface SaveState {
  done: number;
  total: number;
}

interface WallpaperToolProps {
  hidden: boolean;
  reader: ReaderChoice;
  onReaderChange: (reader: ReaderChoice) => void;
}

export function WallpaperTool({ hidden, reader, onReaderChange }: WallpaperToolProps) {
  const { items, active, refused, add, remove, clear, open, frame, frameAll } = useWallpapers();
  const [chosen, setChosen] = useState<Settings>(() => ({
    ...DEFAULT_WALLPAPER_SETTINGS,
    showBezel: hasRoomForFrame(),
  }));
  const [realSize, setRealSize] = useState(false);
  const [saving, setSaving] = useState<SaveState | null>(null);
  const [failed, setFailed] = useState<string[]>([]);

  const bar = useKeepFocus<HTMLDivElement>(saving === null);

  const settings = useMemo<Settings>(
    () => ({ ...chosen, deviceId: reader.deviceId, ...screenOf(reader, chosen.orientation) }),
    [chosen, reader]
  );
  const change = useCallback((patch: Partial<Settings>) => setChosen((prev) => ({ ...prev, ...patch })), []);
  const addFiles = useCallback((files: File[]) => void add(files), [add]);

  /** Draws and encodes the pictures one by one; one that fails does not stop the others. */
  const save = async () => {
    const list = items;
    const prefix = settings.filenamePrefix.trim();
    const size = `${settings.screenWidth}x${settings.screenHeight}`;
    const digits = Math.max(2, String(list.length).length);
    const made: Array<{ name: string; blob: Blob }> = [];
    const bad: string[] = [];
    setFailed([]);
    setSaving({ done: 0, total: list.length });

    const nameFor = (item: WallpaperItem, index: number, ext: string) => {
      const n = String(index + 1).padStart(digits, '0');
      if (prefix) return `${prefix}${n}.${ext}`;
      return list.length === 1 ? `${stem(item.name)} [${size}].${ext}` : `${n}_${stem(item.name)}_${size}.${ext}`;
    };

    for (let i = 0; i < list.length; i++) {
      try {
        const img = await loadPicture(list[i].objectUrl);
        const { exportCanvas } = renderWallpaperCanvas(img, list[i].transform, settings);
        const { blob, ext } = await exportWallpaperBlob(exportCanvas, settings);
        made.push({ name: nameFor(list[i], i, ext), blob });
      } catch {
        bad.push(list[i].name);
      }
      setSaving({ done: i + 1, total: list.length });
      await new Promise((resolve) => setTimeout(resolve, 0)); // let the progress show
    }

    if (list.length === 1 && made.length === 1) {
      triggerDownload(made[0].blob, made[0].name);
    } else if (made.length > 0) {
      const zip = new JSZip();
      for (const file of made) zip.file(file.name, file.blob);
      triggerDownload(
        await zip.generateAsync({ type: 'blob' }),
        prefix ? `${prefix.replace(/[_-]+$/, '')}_wallpapers.zip` : `Ereader-Studio-Wallpapers-${size}.zip`
      );
    }
    setFailed(bad);
    setSaving(null);
  };

  const what = [
    `${settings.screenWidth}×${settings.screenHeight} pixels`,
    `.${settings.fileType}`,
    settings.screenColor === 'color' ? 'color' : `${2 ** settings.depth} grays`,
  ].join(', ');

  const problems = refused.length > 0 && (
    <div role="alert">
      <Note kind="warning">
        {refused.join(', ')}: {refused.length === 1 ? 'this file is' : 'these files are'} not a picture this browser
        can read. Use PNG, JPG, WebP, BMP, GIF or AVIF.
      </Note>
    </div>
  );

  return (
    <Bench
      name="Wallpaper"
      hidden={hidden}
      start={
        !active && (
          <Start
            title="Put your own picture on the sleep screen"
            text="Fits any photo or drawing to your reader, in the grays its screen can show."
            button="Choose pictures"
            hint={
              <>
                or drop them anywhere, many at once.
                <br />
                They stay on this device.
              </>
            }
            accept={PICTURE_ACCEPT}
            multiple
            onFiles={addFiles}
            steps={[
              { title: 'Add pictures', text: 'PNG, JPG, WebP, BMP, GIF or AVIF' },
              { title: 'Move and zoom', text: 'See it on the reader as you drag' },
              { title: 'Save', text: 'BMP or PNG, the exact size of the screen' },
            ]}
            art={<WallpaperArt />}
          >
            {problems}
            {reader.deviceId === 'custom' && <CustomScreen wide reader={reader} onChange={onReaderChange} />}
          </Start>
        )
      }
      pinned={!!active}
      onFiles={addFiles}
      side={
        <>
          <CustomScreen reader={reader} onChange={onReaderChange} />
          <SideTitle note={items.length || undefined}>Pictures</SideTitle>
          {active && problems && <div className="mb-2.5">{problems}</div>}
          {items.length === 0 ? (
            <p className="text-sm text-mute">No pictures yet.</p>
          ) : (
            <>
              <PictureList items={items} activeId={active?.id} onOpen={open} onRemove={remove} />
              <div className="my-2">
                <TextButton onClick={clear}>Remove all</TextButton>
              </div>
              <FileButton small accept={PICTURE_ACCEPT} multiple onFiles={addFiles}>
                Add pictures
              </FileButton>
            </>
          )}
        </>
      }
      middle={
        active && (
          <>
            <div className="flex on-bench min-h-[52px] items-center gap-3 px-2.5 py-1.5 lg:px-3.5">
              <p className="min-w-0 flex-1 truncate text-sm text-mute">Drag the picture to move it</p>
              <div className="flex gap-1.5">
                <ToolToggle
                  icon={FileText}
                  label="Like paper"
                  on={settings.einkSimulation}
                  onChange={(einkSimulation) => change({ einkSimulation })}
                />
                <ToolToggle icon={Scaling} label="Real size" on={realSize} onChange={setRealSize} />
                <ToolToggle
                  icon={Smartphone}
                  label="Frame"
                  on={settings.showBezel}
                  onChange={(showBezel) => change({ showBezel })}
                />
              </div>
            </div>
            <WallpaperStage
              item={active}
              settings={settings}
              framed={settings.showBezel}
              realSize={realSize}
              onFrame={frame}
            />
            {settings.einkSimulation && (
              <p className="bg-panel px-3.5 py-1.5 text-[13px] text-mute">
                “Like paper” changes only this preview. The saved file keeps its exact grays.
              </p>
            )}
          </>
        )
      }
      settings={
        <WallpaperSettings
          settings={settings}
          active={active}
          count={items.length}
          onChange={change}
          onFrame={frame}
          onFrameAll={frameAll}
        />
      }
      bar={
        <div ref={bar} className="flex min-h-[62px] items-center gap-3 px-3.5 py-2 lg:gap-5">
          <div role="status" className="min-w-0 flex-1 text-[13px] leading-snug lg:text-sm">
            {saving ? (
              <div className="max-w-md space-y-1.5">
                <b>
                  Saving {saving.done} of {saving.total}
                </b>
                <Progress label="Saving" value={(saving.done / saving.total) * 100} />
              </div>
            ) : (
              <>
                <b className="lg:text-[15px]">
                  {items.length > 0 ? plural(items.length, 'picture') : 'No pictures yet'}
                </b>
                <br />
                {failed.length > 0 ? (
                  <span className="text-bad">Could not be saved: {failed.join(', ')}</span>
                ) : (
                  what
                )}
              </>
            )}
          </div>
          <MainButton
            icon={Download}
            disabled={items.length === 0 || saving !== null}
            onClick={() => void save()}
            className="min-w-36 lg:min-w-60"
          >
            {items.length > 1 ? `Save ${items.length} pictures (.zip)` : `Save as .${settings.fileType}`}
          </MainButton>
        </div>
      }
    />
  );
}

function WallpaperArt() {
  return (
    <>
      <div className="art-card top-[4cqw] left-0 w-[50cqw] -rotate-6">
        <img src={harbor} alt="" />
      </div>
      <div className="art-main">
        <ArtReader>
          <img src={harborReader} alt="" />
        </ArtReader>
      </div>
    </>
  );
}

function PictureList({
  items,
  activeId,
  onOpen,
  onRemove,
}: {
  items: WallpaperItem[];
  activeId: string | undefined;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <ul className="flex gap-2 overflow-x-auto p-1 lg:-mx-1 lg:block lg:space-y-2 lg:overflow-visible">
      {items.map((item) => {
        const on = item.id === activeId;
        return (
          <li
            key={item.id}
            className={`relative w-52 shrink-0 rounded-md lg:w-auto ${on ? 'bg-soft' : 'hover:bg-hover'}`}
          >
            <button
              type="button"
              aria-current={on || undefined}
              onClick={() => onOpen(item.id)}
              className="flex w-full items-center gap-2.5 rounded-md p-1.5 pr-9 text-left"
            >
              <img src={item.objectUrl} alt="" className="h-16 w-16 shrink-0 rounded-sm bg-white object-cover" />
              <span className="min-w-0 text-[13px] leading-snug">
                <span className="line-clamp-2 font-semibold wrap-anywhere">{item.name}</span>
                <span className="text-mute">
                  {item.width}×{item.height}
                </span>
              </span>
            </button>
            <IconButton
              icon={X}
              label={`Remove ${item.name}`}
              onClick={() => onRemove(item.id)}
              className="absolute top-0 right-0"
            />
          </li>
        );
      })}
    </ul>
  );
}
