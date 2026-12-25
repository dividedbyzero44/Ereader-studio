import { FileText, Image as ImageIcon, Moon, Sun, Type, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReaderPicker } from './components/ReaderPicker';
import { ConverterTool } from './components/converter/ConverterTool';
import { FontTool } from './components/font/FontTool';
import { IconButton } from './components/ui/controls';
import { WallpaperTool } from './components/wallpaper/WallpaperTool';
import { DEFAULT_SETTINGS } from './constants/devices';
import { formatsForReader } from './lib/readerRules';
import type { ConversionSettings } from './types/converter';
import type { ReaderChoice } from './types/reader';

type ToolId = 'files' | 'wallpaper' | 'font';

const TOOLS: Array<{ id: ToolId; name: string; short: string; icon: LucideIcon }> = [
  { id: 'files', name: 'Convert files', short: 'Files', icon: FileText },
  { id: 'wallpaper', name: 'Wallpaper', short: 'Wallpaper', icon: ImageIcon },
  { id: 'font', name: 'Font pack', short: 'Font', icon: Type },
];

const THEME_KEY = 'ereader-studio-theme';

const FIRST_READER: ReaderChoice = {
  deviceId: DEFAULT_SETTINGS.deviceId,
  firmware: 'skelfih',
  customWidth: DEFAULT_SETTINGS.customWidth,
  customHeight: DEFAULT_SETTINGS.customHeight,
  customPpi: DEFAULT_SETTINGS.customPpi,
};

const screenOf = ({ deviceId, customWidth, customHeight, customPpi }: ReaderChoice) => ({
  deviceId,
  customWidth,
  customHeight,
  customPpi,
});

export default function App() {
  const [tool, setTool] = useState<ToolId>('files');
  const [reader, setReader] = useState<ReaderChoice>(FIRST_READER);
  const [settings, setSettings] = useState<ConversionSettings>(DEFAULT_SETTINGS);
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  const changeSettings = useCallback(
    (patch: Partial<ConversionSettings>) => setSettings((prev) => ({ ...prev, ...patch })),
    []
  );

  /** A new reader or firmware brings its own file format; the size fields do not touch the format. */
  const changeReader = useCallback(
    (next: ReaderChoice) => {
      const other = next.deviceId !== reader.deviceId || next.firmware !== reader.firmware;
      setReader(next);
      if (other) setSettings((prev) => ({ ...prev, ...formatsForReader(next, prev.xtcBitDepth) }));
    },
    [reader]
  );

  const reset = useCallback(
    () => setSettings({ ...DEFAULT_SETTINGS, ...formatsForReader(reader, DEFAULT_SETTINGS.xtcBitDepth) }),
    [reader]
  );

  const fullSettings = useMemo(() => ({ ...settings, ...screenOf(reader) }), [settings, reader]);

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:min-h-[600px]">
      {/* On a phone the name scrolls away; the tools and the reader stay. */}
      <header className="sticky -top-7 z-30 border-b border-edge bg-panel lg:static">
        <h1 className="flex h-7 items-end px-3.5 text-sm leading-tight font-bold lg:hidden">Ereader Studio</h1>
        <div className="flex flex-wrap items-center lg:h-[52px] lg:flex-nowrap lg:pr-3.5">
          <p aria-hidden="true" className="hidden w-60 px-3.5 text-base font-bold lg:max-xl:w-[200px] lg:block">
            Ereader Studio
          </p>
          <nav aria-label="Tools" className="flex min-w-0 flex-1 lg:h-full lg:flex-none">
            {TOOLS.map(({ id, name, short, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-label={name}
                aria-current={tool === id ? 'page' : undefined}
                onClick={() => {
                  setTool(id);
                  window.scrollTo(0, 0);
                }}
                className={`flex h-11 min-w-0 flex-1 items-center justify-center gap-2 px-2 text-sm font-semibold focus-visible:-outline-offset-4 lg:h-full lg:flex-none lg:px-3.5 ${
                  tool === id ? 'bg-chosen text-chosen-ink' : 'hover:bg-hover'
                }`}
              >
                <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                <span className="lg:hidden">{short}</span>
                <span className="max-lg:hidden">{name}</span>
              </button>
            ))}
          </nav>
          <div className="order-3 flex w-full items-center h-[49px] border-t border-line px-2.5 lg:order-none lg:h-auto lg:ml-auto lg:w-auto lg:border-t-0 lg:p-0">
            {tool === 'font' ? (
              <p className="flex h-10 items-center text-sm text-mute">For Skelfih Reader</p>
            ) : (
              <ReaderPicker reader={reader} onChange={changeReader} withFirmware={tool === 'files'} />
            )}
          </div>
          <IconButton
            icon={dark ? Sun : Moon}
            label={dark ? 'Use the light theme' : 'Use the dark theme'}
            onClick={() => setDark((v) => !v)}
            className="lg:ml-2"
          />
        </div>
      </header>

      <ConverterTool
        hidden={tool !== 'files'}
        settings={fullSettings}
        reader={reader}
        onChange={changeSettings}
        onReaderChange={changeReader}
        onReset={reset}
      />
      <WallpaperTool hidden={tool !== 'wallpaper'} reader={reader} onReaderChange={changeReader} />
      <FontTool hidden={tool !== 'font'} />
    </div>
  );
}
