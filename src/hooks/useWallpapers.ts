import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_WALLPAPER_TRANSFORM,
  type WallpaperItem,
  type WallpaperTransform,
} from '../types/wallpaper';

export const PICTURE_ACCEPT = 'image/*';
const PICTURE_NAME = /\.(png|jpe?g|webp|bmp|gif|avif|svg)$/i;

export function loadPicture(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('This picture could not be read.'));
    img.src = src;
  });
}

/** The pictures on the table, each with its own framing. */
export function useWallpapers() {
  const [items, setItems] = useState<WallpaperItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(
    () => () => {
      for (const item of itemsRef.current) URL.revokeObjectURL(item.objectUrl);
    },
    []
  );

  const active = items.find((i) => i.id === activeId) ?? items[0];
  const activeRef = useRef(active);
  activeRef.current = active;

  const add = useCallback(async (files: File[]) => {
    const added: WallpaperItem[] = [];
    const bad: string[] = [];
    for (const file of files) {
      if (!file.type.startsWith('image/') && !PICTURE_NAME.test(file.name)) {
        bad.push(file.name);
        continue;
      }
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadPicture(objectUrl);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          name: file.name,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          objectUrl,
          transform: { ...DEFAULT_WALLPAPER_TRANSFORM },
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
        bad.push(file.name);
      }
    }
    setRefused(bad);
    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
      setActiveId((cur) => cur ?? added[0].id);
    }
  }, []);

  const remove = useCallback((id: string) => {
    const target = itemsRef.current.find((i) => i.id === id);
    if (target) URL.revokeObjectURL(target.objectUrl);
    setItems((prev) => prev.filter((i) => i.id !== id));
    setActiveId((cur) => (cur === id ? null : cur));
  }, []);

  const clear = useCallback(() => {
    for (const item of itemsRef.current) URL.revokeObjectURL(item.objectUrl);
    setItems([]);
    setActiveId(null);
    setRefused([]);
  }, []);

  /** Changes the framing of the open picture. */
  const frame = useCallback(
    (update: Partial<WallpaperTransform> | ((t: WallpaperTransform) => Partial<WallpaperTransform>)) => {
      const id = activeRef.current?.id;
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? {
                ...it,
                transform: {
                  ...it.transform,
                  ...(typeof update === 'function' ? update(it.transform) : update),
                },
              }
            : it
        )
      );
    },
    []
  );

  const frameAll = useCallback(() => {
    const template = activeRef.current?.transform;
    if (template) setItems((prev) => prev.map((it) => ({ ...it, transform: { ...template } })));
  }, []);

  return { items, active, refused, add, remove, clear, open: setActiveId, frame, frameAll };
}
