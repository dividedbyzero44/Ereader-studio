import { LoaderCircle, Trash2 } from 'lucide-react';
import { memo } from 'react';
import { DOCUMENT_ACCEPT } from '../../lib/fileIntake';
import { formatBytes } from '../../lib/fontPackLayout';
import { outputCount, plural } from '../../lib/pageCounts';
import { isTextBook } from '../../lib/readerRules';
import type { ConversionSettings, QueuedDocument } from '../../types/converter';
import { IconButton } from '../ui/controls';
import { DropButton, SideTitle } from '../ui/layout';

const TYPE_NAMES: Record<QueuedDocument['type'], string> = {
  pdf: 'PDF',
  cbz: 'CBZ',
  zip: 'ZIP',
  epub: 'EPUB',
  images: 'Pictures',
  xtc: 'XTC',
  xtch: 'XTCH',
};

function FileState({ doc, settings }: { doc: QueuedDocument; settings: ConversionSettings }) {
  if (doc.status === 'loading') {
    return (
      <span role="status">
        <LoaderCircle aria-hidden="true" className="mr-1 inline h-3.5 w-3.5 animate-spin" />
        {doc.loaded ? `Reading page ${doc.loaded.done} of ${doc.loaded.total}` : 'Reading the file…'}
      </span>
    );
  }
  if (doc.status === 'error') return <span className="text-bad">{doc.error}</span>;

  const text = isTextBook(doc);
  const kept = doc.pages.filter((p) => p.included).length;
  const chapters = doc.pages.filter((p) => p.chapterTitle).length;
  return (
    <>
      {[
        text ? 'EPUB, text book' : TYPE_NAMES[doc.type],
        formatBytes(doc.file.size),
        `${kept} of ${plural(doc.pageCount, text ? 'chapter' : 'page')} kept`,
        ...(chapters > 0 ? [plural(chapters, 'chapter')] : []),
        ...(text ? [] : [`${plural(outputCount(doc, settings), 'page')} on the reader`]),
      ].join(', ')}
    </>
  );
}

interface FileListProps {
  documents: QueuedDocument[];
  activeId: string | undefined;
  settings: ConversionSettings;
  /** Files cannot be taken away while they are being converted. */
  locked: boolean;
  onAdd: (files: File[]) => void;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}

export const FileList = memo(function FileList({
  documents,
  activeId,
  settings,
  locked,
  onAdd,
  onOpen,
  onRemove,
}: FileListProps) {
  return (
    <section>
      <SideTitle note={documents.length || undefined}>Files</SideTitle>
      {documents.length === 0 ? (
        <p className="text-sm text-mute">No files yet.</p>
      ) : (
        <>
          <ul>
            {documents.map((doc) => {
              const active = doc.id === activeId;
              return (
                <li
                  key={doc.id}
                  className={`flex items-center border-t border-l-[3px] border-t-line pl-2 ${
                    active ? 'border-l-chosen bg-hover' : 'border-l-transparent'
                  }`}
                >
                  <button
                    type="button"
                    aria-current={active || undefined}
                    onClick={() => onOpen(doc.id)}
                    className="min-w-0 flex-1 py-2 text-left"
                  >
                    <span className="block text-sm font-semibold break-words">{doc.title}</span>
                    <span className="block text-[13px] leading-snug break-words text-mute">
                      <FileState doc={doc} settings={settings} />
                    </span>
                  </button>
                  <IconButton
                    icon={Trash2}
                    label={`Remove ${doc.title}`}
                    disabled={locked}
                    onClick={() => onRemove(doc.id)}
                  />
                </li>
              );
            })}
          </ul>
          <DropButton title="Add files" accept={DOCUMENT_ACCEPT} multiple onFiles={onAdd} />
        </>
      )}
    </section>
  );
});
