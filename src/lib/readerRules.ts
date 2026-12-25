/**
 * Which file format belongs to which e-reader, and which files can be converted with the
 * formats that are switched on. Pure functions, so the interface never decides this by itself.
 */

import { DEVICE_PRESETS } from '../constants/devices';
import type { ConversionSettings, QueuedDocument } from '../types/converter';
import type { ReaderChoice } from '../types/reader';

export const METALIO_ID = 'metalio-4-plus';

export type FormatPatch = Pick<ConversionSettings, 'outputFormats' | 'xtcBitDepth'>;

/** The format a reader opens best. Skelfih Reader on the Metalio cannot open .xtc / .xtch. */
export function ownFormat(reader: ReaderChoice): 'epub' | 'xtch' | 'xtc' {
  if (reader.deviceId === METALIO_ID) {
    return reader.firmware === 'skelfih' ? 'epub' : 'xtch';
  }
  const preset = DEVICE_PRESETS.find((d) => d.id === reader.deviceId) ?? DEVICE_PRESETS[0];
  return preset.recommendedFormat;
}

/** Choosing a reader switches on its own format and nothing else. */
export function formatsForReader(
  reader: ReaderChoice,
  bitDepth: ConversionSettings['xtcBitDepth']
): FormatPatch {
  const format = ownFormat(reader);
  if (format === 'epub') {
    return { outputFormats: { epub: true, xtc: false }, xtcBitDepth: bitDepth };
  }
  return {
    outputFormats: { epub: false, xtc: true },
    xtcBitDepth: format === 'xtc' ? '1bit' : '2bit',
  };
}

export function readerName(reader: ReaderChoice): string {
  return (DEVICE_PRESETS.find((d) => d.id === reader.deviceId) ?? DEVICE_PRESETS[0]).name;
}

/** Names of the formats that are switched on, such as "EPUB" or ".xtch and EPUB". */
export function formatNames(settings: ConversionSettings): string {
  const names: string[] = [];
  if (settings.outputFormats.xtc) names.push(settings.xtcBitDepth === '2bit' ? '.xtch' : '.xtc');
  if (settings.outputFormats.epub) names.push('EPUB');
  return names.join(' and ');
}

/** A reason why the chosen formats do not suit the reader, or null. */
export function formatProblem(reader: ReaderChoice, settings: ConversionSettings): string | null {
  if (!settings.outputFormats.xtc || ownFormat(reader) !== 'epub') return null;
  if (reader.deviceId === METALIO_ID) {
    return 'Skelfih Reader cannot open .xtch or .xtc files. Choose EPUB.';
  }
  return `.xtch and .xtc files are made for Metalio (stock firmware) and Xteink readers. For ${
    reader.deviceId === 'custom' ? 'other readers' : readerName(reader)
  }, choose EPUB.`;
}

export const isTextBook = (doc: Pick<QueuedDocument, 'type' | 'epubKind'>): boolean =>
  doc.type === 'epub' && doc.epubKind === 'reflowable';

/** An .xtc / .xtch file whose pages are copied into an EPUB pixel for pixel. */
export function isExactCopy(
  doc: Pick<QueuedDocument, 'type'>,
  settings: ConversionSettings
): boolean {
  return (
    (doc.type === 'xtc' || doc.type === 'xtch') &&
    settings.outputFormats.epub &&
    !settings.outputFormats.xtc &&
    settings.preserveXtcLossless
  );
}

const isLoaded = (doc: QueuedDocument) =>
  (doc.status === 'ready' || doc.status === 'done') && doc.pages.some((p) => p.included);

/** Text books can only be saved as EPUB; without EPUB they are left out, not turned into an error. */
export function textBooksLeftOut(
  docs: readonly QueuedDocument[],
  settings: ConversionSettings
): QueuedDocument[] {
  if (settings.outputFormats.epub) return [];
  return docs.filter((d) => isLoaded(d) && isTextBook(d));
}

/** The files that will be converted when the button is pressed. */
export function convertibleDocuments(
  docs: readonly QueuedDocument[],
  settings: ConversionSettings
): QueuedDocument[] {
  if (!settings.outputFormats.epub && !settings.outputFormats.xtc) return [];
  return docs.filter((d) => isLoaded(d) && (settings.outputFormats.epub || !isTextBook(d)));
}
