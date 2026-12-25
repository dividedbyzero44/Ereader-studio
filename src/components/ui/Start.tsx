import type { ReactNode } from 'react';
import { FileButton } from './layout';

interface StartProps {
  title: string;
  text: string;
  button: string;
  hint: ReactNode;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  steps: ReadonlyArray<{ title: string; text: string }>;
  art: ReactNode;
  /** Problems with a file, or fields for the chosen reader. */
  children?: ReactNode;
}

/** What a tool shows before it has a file: what it does, one button, and a picture of the result. */
export function Start({
  title,
  text,
  button,
  hint,
  accept,
  multiple,
  disabled,
  onFiles,
  steps,
  art,
  children,
}: StartProps) {
  return (
    <div className="start">
      <div className="start-words">
        <h2 className="text-[32px] leading-[1.1] font-bold tracking-tight text-balance lg:text-[46px] lg:max-xl:text-[40px]">
          {title}
        </h2>
        <p className="mt-3 max-w-[32rem] text-base text-mute lg:mt-4 lg:text-lg">{text}</p>
        <div className="mt-5 rounded-xl bg-panel p-4 text-ink lg:mt-6 lg:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <FileButton accept={accept} multiple={multiple} disabled={disabled} onFiles={onFiles}>
              {button}
            </FileButton>
            <p className="min-w-0 flex-1 text-sm text-mute">{hint}</p>
          </div>
          {children && <div className="mt-4 space-y-3 empty:hidden">{children}</div>}
        </div>
        <ol className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-3">
          {steps.map((s) => (
            <li key={s.title}>
              <b className="block text-[15px]">{s.title}</b>
              <span className="block text-sm text-mute">{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
      <div aria-hidden="true" className="start-art">
        <span className="start-sun" />
        {art}
      </div>
    </div>
  );
}

/** An e-reader for the start picture; its place and size come from the class. */
export function ArtReader({ children }: { children: ReactNode }) {
  return (
    <div className="art-reader">
      <div className="art-screen">{children}</div>
    </div>
  );
}
