import { useEffect, useRef, useState } from 'react';
import { loadPicture } from '../../hooks/useWallpapers';
import { renderWallpaperCanvas } from '../../lib/wallpaperProcessor';
import type { WallpaperItem, WallpaperSettings, WallpaperTransform } from '../../types/wallpaper';
import { ReaderStage } from '../ReaderStage';

interface WallpaperStageProps {
  item: WallpaperItem;
  settings: WallpaperSettings;
  framed: boolean;
  realSize: boolean;
  onFrame: (update: (t: WallpaperTransform) => Partial<WallpaperTransform>) => void;
}

/** The wallpaper as it will be saved. Drag it with the mouse, a pen or a finger. */
export function WallpaperStage({ item, settings, framed, realSize, onFrame }: WallpaperStageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const picture = useRef<{ url: string; img: HTMLImageElement } | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        if (picture.current?.url !== item.objectUrl) {
          const img = await loadPicture(item.objectUrl);
          if (cancelled) return;
          picture.current = { url: item.objectUrl, img };
        }
        const { previewCanvas } = renderWallpaperCanvas(picture.current!.img, item.transform, settings);
        const target = canvas.current;
        if (!target) return;
        target.width = previewCanvas.width;
        target.height = previewCanvas.height;
        target.getContext('2d')?.drawImage(previewCanvas, 0, 0);
        setError(null);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'This picture could not be shown.');
      }
    }, 35);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [item.objectUrl, item.transform, settings]);

  // Ctrl and the wheel zoom the picture; the wheel alone keeps scrolling the page.
  useEffect(() => {
    const el = screen.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.05 : -0.05;
      onFrame((t) => ({ zoom: Math.max(0.25, Math.min(4, Number((t.zoom + step).toFixed(2)))) }));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onFrame]);

  return (
    <>
      {error && (
        <p role="alert" className="bg-panel px-3.5 py-2 text-sm text-bad">
          {error}
        </p>
      )}
      <ReaderStage
        width={settings.screenWidth}
        height={settings.screenHeight}
        framed={framed}
        realSize={realSize}
        screenRef={screen}
        screenClass="cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const from = drag.current;
          if (!from) return;
          const scale = settings.screenWidth / Math.max(1, e.currentTarget.clientWidth);
          const dx = (e.clientX - from.x) * scale;
          const dy = (e.clientY - from.y) * scale;
          drag.current = { x: e.clientX, y: e.clientY };
          onFrame((t) => ({ panX: t.panX + dx, panY: t.panY + dy }));
        }}
        onPointerUp={() => {
          if (!drag.current) return;
          drag.current = null;
          onFrame((t) => ({ panX: Math.round(t.panX), panY: Math.round(t.panY) }));
        }}
      >
        <canvas ref={canvas} role="img" aria-label={`${item.name} as it will be saved`} />
      </ReaderStage>
    </>
  );
}
