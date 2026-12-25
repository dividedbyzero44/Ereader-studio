import { useCallback, useMemo, useRef, useState } from 'react';
import { loadDocumentFile, loadRawImageFiles, type LoadedDocumentResult } from '../lib/documentLoader';
import {
  documentType,
  moveEntry,
  plainLoadError,
  sortDroppedFiles,
  withoutExtension,
} from '../lib/fileIntake';
import type { PageItem, PageRotation, QueuedDocument } from '../types/converter';

export type BookDetails = Pick<QueuedDocument, 'title' | 'author' | 'publisher' | 'language'>;

/** Everything that can be done to the pages of the open file. Stays the same object, so lists need not redraw. */
export interface PageActions {
  show: (pageId: string) => void;
  keep: (pageId: string, included: boolean) => void;
  keepOnly: (numbers: ReadonlySet<number>) => void;
  keepAll: (included: boolean) => void;
  move: (from: number, to: number) => void;
  turn: (pageId: string) => void;
  setCover: (pageId: string) => void;
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function useDocuments() {
  const [documents, setDocuments] = useState<QueuedDocument[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pageId, setPageId] = useState<string | null>(null);
  const documentsRef = useRef(documents);
  documentsRef.current = documents;
  const removedIds = useRef(new Set<string>());

  const activeDoc = documents.find((d) => d.id === activeId) ?? documents[0];
  const activeRef = useRef(activeDoc);
  activeRef.current = activeDoc;
  const page = activeDoc?.pages.find((p) => p.id === pageId) ?? activeDoc?.pages[0];

  const patch = useCallback((id: string, change: Partial<QueuedDocument>) => {
    setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, ...change } : d)));
  }, []);

  /** Puts a file in the list, reads it, and shows its pages or the reason why it cannot be used. */
  const load = useCallback(
    async (
      placeholder: Pick<QueuedDocument, 'file' | 'type' | 'title'>,
      read: (onProgress: (done: number, total: number) => void) => Promise<LoadedDocumentResult>
    ) => {
      const id = newId();
      setDocuments((prev) => [
        ...prev,
        {
          ...placeholder,
          id,
          author: '',
          publisher: 'Ereader Studio',
          language: 'en-US',
          pageCount: 0,
          pages: [],
          status: 'loading',
        },
      ]);
      setActiveId((cur) => cur ?? id);
      let lastShown = 0;
      try {
        const result = await read((done, total) => {
          const now = performance.now();
          if (now - lastShown < 150) return;
          lastShown = now;
          patch(id, { loaded: { done, total } });
        });
        if (removedIds.current.has(id)) {
          result.handle.dispose();
          return;
        }
        patch(id, {
          type: result.type,
          epubKind: result.epubKind,
          sourceBytes: result.sourceBytes,
          title: result.title,
          author: result.author,
          ...(result.publisher ? { publisher: result.publisher } : {}),
          ...(result.language ? { language: result.language } : {}),
          pageCount: result.pages.length,
          pages: result.pages,
          handle: result.handle,
          status: 'ready',
          loaded: undefined,
        });
        // Do not leave a damaged file open when there is a good one.
        if (activeRef.current?.status === 'error') setActiveId(id);
      } catch (err) {
        patch(id, {
          status: 'error',
          loaded: undefined,
          error: plainLoadError(placeholder.file.name, err),
        });
      }
    },
    [patch]
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      const { pictures, documents: others } = sortDroppedFiles(files);
      if (pictures.length > 0) {
        const title =
          pictures.length === 1
            ? pictures[0].name.replace(/\.[^.]+$/, '')
            : `Comic Images (${pictures.length} pages)`;
        await load({ file: pictures[0], type: 'images', title }, (p) => loadRawImageFiles(pictures, p));
      }
      for (const file of others) {
        await load({ file, type: documentType(file.name), title: withoutExtension(file.name) }, (p) =>
          loadDocumentFile(file, p)
        );
      }
    },
    [load]
  );

  const remove = useCallback((id: string) => {
    removedIds.current.add(id);
    documentsRef.current.find((d) => d.id === id)?.handle?.dispose();
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setActiveId((cur) => (cur === id ? null : cur));
  }, []);

  const updateDetails = useCallback(
    (id: string, details: Partial<BookDetails>) => patch(id, details),
    [patch]
  );

  const actions = useMemo<PageActions>(() => {
    const change = (update: (pages: PageItem[]) => PageItem[]) => {
      const id = activeRef.current?.id;
      setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, pages: update(d.pages) } : d)));
    };
    const changeOne = (id: string, update: (page: PageItem) => PageItem) =>
      change((pages) => pages.map((p) => (p.id === id ? update(p) : p)));
    return {
      show: setPageId,
      keep: (id, included) => changeOne(id, (p) => ({ ...p, included })),
      keepOnly: (numbers) =>
        change((pages) => pages.map((p, i) => ({ ...p, included: numbers.has(i + 1) }))),
      keepAll: (included) => change((pages) => pages.map((p) => ({ ...p, included }))),
      move: (from, to) => change((pages) => moveEntry(pages, from, to)),
      turn: (id) =>
        changeOne(id, (p) => ({ ...p, extraRotation: ((p.extraRotation + 90) % 360) as PageRotation })),
      setCover: (id) =>
        change((pages) =>
          pages.map((p) => (p.isCover === (p.id === id) ? p : { ...p, isCover: p.id === id }))
        ),
    };
  }, []);

  return { documents, activeDoc, page, addFiles, remove, open: setActiveId, updateDetails, actions };
}
