import { Plus, Upload } from 'lucide-react';
import { useRef, useState, type DragEvent, type ReactNode } from 'react';

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

interface BenchProps {
  name: string;
  hidden: boolean;
  side: ReactNode;
  middle: ReactNode;
  /** The middle shows a picture that belongs to the settings: keep it in view on a phone. */
  pinned?: boolean;
  /** Nothing is loaded yet: on a phone the drop area comes before everything else. */
  empty?: boolean;
  settings: ReactNode;
  bar: ReactNode;
  onFiles: (files: File[]) => void;
}

/**
 * The light table shared by all tools: material on the left, the work in the middle,
 * settings on the right, the result at the bottom. Files can be dropped anywhere on it.
 */
export function Bench({ name, hidden, side, middle, pinned, empty, settings, bar, onFiles }: BenchProps) {
  const [dropping, setDropping] = useState(false);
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
      className={`${hidden ? '' : 'bench'} flex-1 ${dropping ? 'outline-4 -outline-offset-4 outline-focus' : ''}`}
    >
      <aside
        className={`bench-side border-b border-edge p-3.5 lg:order-none lg:overflow-y-auto lg:border-r lg:border-b-0 ${
          empty ? 'order-2' : ''
        }`}
      >
        {side}
      </aside>
      <section
        className={`bench-middle flex min-h-0 min-w-0 flex-col border-b border-edge bg-bench text-bench-ink lg:order-none lg:border-b-0 ${
          empty ? 'order-1' : ''
        } ${pinned ? 'bench-pinned h-[40vh] min-h-64 lg:h-auto' : ''}`}
      >
        {middle}
      </section>
      <aside
        aria-label="Settings"
        className="bench-settings order-3 flex min-h-0 flex-col border-edge lg:order-none lg:border-l"
      >
        {settings}
      </aside>
      <footer className="bench-bar sticky bottom-0 z-20 order-4 border-t border-edge bg-panel lg:static">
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
      <div role="group" aria-label="Groups of settings" className="flex shrink-0 border-b border-edge">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={active === t.id}
            onClick={() => onChange(t.id)}
            className={`flex-1 border-r border-line px-1 py-3.5 text-center text-sm font-semibold last:border-r-0 focus-visible:-outline-offset-4 ${
              active === t.id ? 'bg-chosen text-chosen-ink' : 'text-mute hover:text-ink'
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

interface DropButtonProps {
  title: string;
  hint?: ReactNode;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  /** The first thing on an empty table, or a small button beside a list. */
  large?: boolean;
  onFiles: (files: File[]) => void;
}

/** A real button for choosing files, so it works with the keyboard and a screen reader too. */
export function DropButton({ title, hint, accept, multiple, disabled, large, onFiles }: DropButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  const Icon = large ? Upload : Plus;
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
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        className={
          large
            ? 'flex w-full max-w-[560px] flex-col items-center justify-center gap-3.5 bg-white px-5 py-9 text-center text-black outline-1 outline-black hover:outline-4 focus-visible:outline-4 focus-visible:outline-focus lg:min-h-[330px]'
            : 'flex w-full items-center gap-2 border border-dashed border-edge bg-field px-2.5 py-2.5 text-left text-sm font-semibold enabled:hover:border-ink disabled:text-mute'
        }
      >
        <Icon aria-hidden="true" className={`shrink-0 ${large ? 'h-9 w-9' : 'h-[18px] w-[18px]'}`} />
        <span>
          <span className={large ? 'block text-[22px] leading-tight font-bold lg:text-[26px]' : ''}>{title}</span>
          {hint && <span className="mt-2 block text-[15px] text-[#55554f]">{hint}</span>}
        </span>
      </button>
    </>
  );
}

/** The middle of an empty table. */
export function EmptyMiddle({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 items-center justify-center p-5">{children}</div>;
}
