import type { ConversionSettings, PageItem, QueuedDocument } from '../types/converter';
import { getPreviewSplitOverlays } from './pageSplitter';
import { isExactCopy, isTextBook } from './readerRules';

/** The parts one page is cut into, in reading order. */
export const pageCuts = (page: PageItem, settings: ConversionSettings) =>
  getPreviewSplitOverlays(page.width, page.height, page.extraRotation, settings, page.isCover);

/** How many pages (or chapters, for a text book) the finished file has. */
export function outputCount(doc: QueuedDocument, settings: ConversionSettings): number {
  const kept = doc.pages.filter((p) => p.included);
  if (isTextBook(doc) || isExactCopy(doc, settings)) return kept.length;
  return kept.reduce((sum, page) => sum + pageCuts(page, settings).length, 0);
}

export const plural = (n: number, word: string): string =>
  `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

/** "9 pages and 6 chapters" for a list of files. */
export function countText(docs: readonly QueuedDocument[], settings: ConversionSettings): string {
  let pages = 0;
  let chapters = 0;
  for (const doc of docs) {
    if (isTextBook(doc)) chapters += outputCount(doc, settings);
    else pages += outputCount(doc, settings);
  }
  return [pages && plural(pages, 'page'), chapters && plural(chapters, 'chapter')]
    .filter(Boolean)
    .join(' and ');
}
