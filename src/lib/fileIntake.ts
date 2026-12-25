/** Sorts dropped or chosen files, and reads page ranges typed by the user. */

import type { QueuedDocument } from '../types/converter';

const IMAGE_NAME = /\.(png|jpe?g|webp|gif|bmp|avif)$/i;
const DOCUMENT_NAME = /\.(pdf|cbz|zip|epub|xtc|xtch)$/i;

export const DOCUMENT_ACCEPT =
  '.pdf,.cbz,.zip,.epub,.xtc,.xtch,.png,.jpg,.jpeg,.webp,.gif,.bmp,.avif,image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif';

type FileLike = Pick<File, 'name' | 'type'>;

const isPicture = (file: FileLike) => IMAGE_NAME.test(file.name) || file.type.startsWith('image/');

/** Loose pictures become one comic; every other file is a document of its own. */
export function sortDroppedFiles<T extends FileLike>(files: readonly T[]): { pictures: T[]; documents: T[] } {
  return {
    pictures: files.filter(isPicture),
    documents: files.filter((f) => !isPicture(f)),
  };
}

export function documentType(fileName: string): QueuedDocument['type'] {
  const ext = fileName.toLowerCase().match(DOCUMENT_NAME)?.[1];
  return (ext as QueuedDocument['type'] | undefined) ?? 'cbz';
}

export const withoutExtension = (fileName: string): string => fileName.replace(DOCUMENT_NAME, '');

/** Says why a file cannot be used, without the inner words of the libraries that read it. */
export function plainLoadError(fileName: string, err: unknown): string {
  const ext = fileName.toLowerCase().match(DOCUMENT_NAME)?.[1];
  if (!ext && !IMAGE_NAME.test(fileName)) {
    return 'This kind of file cannot be converted. Use PDF, CBZ, ZIP, EPUB, XTC, XTCH, PNG or JPG.';
  }
  const message = err instanceof Error ? err.message : '';
  if (/password/i.test(message)) return 'This PDF is protected with a password. Remove the password first.';
  if (/central directory|corrupted zip|is this a zip|end of data reached|invalid pdf|magic/i.test(message)) {
    return `This file is damaged, or it is not a real .${ext} file.`;
  }
  return message || 'This file could not be read.';
}

/** "1-10, 15" as a set of page numbers from 1 to `maxPages`. */
export function parsePageRange(input: string, maxPages: number): Set<number> {
  const result = new Set<number>();
  for (const raw of input.split(',')) {
    const part = raw.trim();
    const match = part.match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!match) continue;
    const a = Number(match[1]);
    const b = Number(match[2] ?? match[1]);
    const end = Math.min(maxPages, Math.max(a, b));
    for (let i = Math.max(1, Math.min(a, b)); i <= end; i++) result.add(i);
  }
  return result;
}

/** A copy of the list with one entry moved. The same list comes back if the move is not possible. */
export function moveEntry<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** Makes equal names different, so no file in a .zip replaces another. */
export function uniqueNames(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const dot = name.lastIndexOf('.');
    const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
    let next = name;
    for (let n = 2; used.has(next.toLowerCase()); n++) next = `${stem} (${n})${ext}`;
    used.add(next.toLowerCase());
    return next;
  });
}
