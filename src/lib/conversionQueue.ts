/**
 * Runs the conversion one file at a time, so a damaged file or Cancel never costs the files
 * that are already finished.
 */

import type {
  ConversionProgress,
  ConversionSettings,
  GeneratedArtifact,
  QueuedDocument,
} from '../types/converter';

export type ConvertDocuments = (
  documents: QueuedDocument[],
  settings: ConversionSettings,
  onProgress: (progress: ConversionProgress) => void,
  signal: AbortSignal
) => Promise<GeneratedArtifact[]>;

export interface ConversionFailure {
  documentId: string;
  title: string;
  message: string;
}

export interface QueueResult {
  artifacts: GeneratedArtifact[];
  failures: ConversionFailure[];
  cancelled: boolean;
}

export async function runConversionQueue(
  documents: readonly QueuedDocument[],
  settings: ConversionSettings,
  onProgress: (progress: ConversionProgress) => void,
  signal: AbortSignal,
  convert: ConvertDocuments
): Promise<QueueResult> {
  const artifacts: GeneratedArtifact[] = [];
  const failures: ConversionFailure[] = [];
  const total = documents.length;

  for (let i = 0; i < total; i++) {
    if (signal.aborted) return { artifacts, failures, cancelled: true };
    const doc = documents[i];
    try {
      const made = await convert(
        [doc],
        settings,
        (p) =>
          onProgress({
            ...p,
            docIndex: i,
            docTotal: total,
            overallPercent: Math.round(((i + p.overallPercent / 100) / total) * 100),
          }),
        signal
      );
      artifacts.push(...made);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { artifacts, failures, cancelled: true };
      }
      failures.push({
        documentId: doc.id,
        title: doc.title,
        message: err instanceof Error ? err.message : 'This file could not be converted.',
      });
    }
  }
  return { artifacts, failures, cancelled: false };
}
