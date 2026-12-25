import { Plus } from 'lucide-react';
import { useRef, useState, type DragEvent, type ReactNode } from 'react';
import { MainButton } from './controls';

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

interface BenchProps {
  name: string;
  hidden: boolean;
  side: ReactNode;
  middle: ReactNode;
  /** The middle shows a picture that belongs to the settings: keep it in view on a phone. */
  pinned?: boolean;
  /** Nothing is loaded yet: this page shows instead of the table. */
  start?: ReactNode;
  /** The bar still has something for the user, so it stays under the start page. */
  keepBar?: boolean;
  settings: ReactNode;
  bar: ReactNode;
  onFiles: (files: File[]) => void;
}

/**
 * The light table shared by all tools: material on the left, the work in the middle,
 * settings on the right, the result at the bottom. Files can be dropped anywhere on it.
 */
export function Bench({ name, hidden, side, middle, pinned, start, keepBar, settings, bar, onFiles }: BenchProps) {
  const [dropping, setDropping] = useState(false);
  const started = !start;
  return (
    <main
      aria-label={name}
      hidden={hidden}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setDropping(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setDropping(false);
        if (e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
      }}
      className={`${hidden ? '' : started ? 'bench' : 'flex min-h-0 flex-col'} relative flex-1`}
    >
      {dropping && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 z-40 rounded-xl border-4 border-dashed border-chosen"
        />
      )}
      {start}
      <aside hidden={!started} className="bench-side p-3.5 lg:overflow-y-auto">
        {side}
      </aside>
      <section
        hidden={!started}
        className={`bench-middle flex min-h-0 min-w-0 flex-col bg-bench text-bench-ink ${pinned ? 'bench-pinned h-[40vh] min-h-64 lg:h-auto' : ''}`}
      >
        {middle}
      </section>
      <aside
        aria-label="Settings"
        hidden={!started}
        className="bench-settings flex min-h-0 flex-col"
      >
        {settings}
      </aside>
      <footer
        hidden={!started && !keepBar}
        className="bench-bar sticky bottom-0 z-20 border-t border-line bg-panel lg:static"
      >
        {bar}
      </footer>
    </main>
  );
}

export function SideTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <h2 className="mb-2 flex items-baseline justify-between gap-2 text-sm font-bold">
      {children}
      {note && <span className="text-[13px] font-normal text-mute">{note}</span>}
    </h2>
  );
}

export interface Tab<T extends string> {
  id: T;
  label: string;
}

/** Groups of settings; one group shows at a time. */
export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  children,
}: {
  tabs: ReadonlyArray<Tab<T>>;
  active: T;
  onChange: (id: T) => void;
  children: ReactNode;
}) {
  return (
    <>
      <div role="group" aria-label="Groups of settings" className="mx-4 mt-4 flex shrink-0 gap-1 rounded-md bg-field p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={active === t.id}
            onClick={() => onChange(t.id)}
            className={`min-h-9 flex-1 rounded-sm px-1 py-2 text-center text-sm font-semibold ${
              active === t.id ? 'bg-chosen text-chosen-ink' : 'text-mute hover:bg-hover hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 space-y-4 p-4 lg:overflow-y-auto">{children}</div>
    </>
  );
}

interface FileButtonProps {
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  /** A quiet button beside a list instead of the main one. */
  small?: boolean;
  onFiles: (files: File[]) => void;
  children: ReactNode;
}

/** A real button for choosing files, so it works with the keyboard and a screen reader too. */
export function FileButton({ accept, multiple, disabled, small, onFiles, children }: FileButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  const choose = () => input.current?.click();
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = '';
        }}
      />
      {small ? (
        <button
          type="button"
          disabled={disabled}
          onClick={choose}
          className="mt-1 flex w-full items-center gap-2 rounded-md px-2.5 py-2.5 text-left text-sm font-bold text-chosen enabled:hover:bg-hover disabled:text-mute"
        >
          <Plus aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
          {children}
        </button>
      ) : (
        <MainButton disabled={disabled} onClick={choose} className="min-h-12 px-7 text-base">
          {children}
        </MainButton>
      )}
    </>
  );
}

/** A message in the middle of the table. */
export function EmptyMiddle({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 items-center justify-center p-5">{children}</div>;
}
