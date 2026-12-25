import { ChevronDown, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';

/** Small text under or beside a control. */
export function Hint({ children }: { children: ReactNode }) {
  return <span className="block text-[13px] leading-snug font-normal text-mute">{children}</span>;
}

const LABEL = 'mb-1.5 block text-sm font-semibold';
/** One of a row of short choices. */
const PILL = 'flex flex-1 flex-col justify-center rounded-sm py-2 text-center text-sm leading-tight font-semibold';
/** A choice with an explanation, as a card of its own. */
const CARD = 'relative flex flex-1 flex-col justify-center gap-0.5 rounded-md border px-3.5 py-2.5 text-sm leading-tight font-semibold';
const CARD_ON = 'border-chosen bg-soft inset-ring-1 inset-ring-chosen';
const CARD_OFF = 'border-line bg-field hover:border-chosen';

export interface Option<T extends string> {
  value: T;
  label: ReactNode;
  hint?: ReactNode;
}

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<Option<T>>;
  onChange: (value: T) => void;
  hideLabel?: boolean;
  disabled?: boolean;
  /** Boxes as wide as their text, on one line. */
  compact?: boolean;
  /** Many compact boxes: go on in a second line where the screen is narrow. */
  wrap?: boolean;
  stacked?: boolean;
}

/** One of a few: boxes in a row, or cards below each other, with real radio buttons. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  hideLabel,
  disabled,
  compact,
  wrap,
  stacked,
}: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className={compact && !wrap ? 'shrink-0' : 'min-w-0'}>
      <legend className={hideLabel ? 'sr-only' : LABEL}>{label}</legend>
      <div
        className={`flex ${stacked ? 'flex-col gap-2' : `gap-1 rounded-md bg-field p-1 ${wrap ? 'flex-wrap' : ''}`}`}
      >
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={o.value}
              className={`choice relative flex min-w-0 ${
                compact ? 'shrink-0 grow basis-auto whitespace-nowrap' : 'flex-1'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
              />
              <span
                className={
                  stacked
                    ? `${CARD} ${on ? CARD_ON : CARD_OFF}`
                    : `${PILL} ${wrap ? 'px-1.5' : 'px-2.5'} ${on ? 'bg-chosen text-chosen-ink' : disabled ? 'text-mute' : 'hover:bg-hover'}`
                }
              >
                {o.label}
                {o.hint && (
                  <span className={`text-[13px] font-normal ${on && !stacked ? '' : 'text-mute'}`}>{o.hint}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** One card of a choice where several may be on. */
export function ToggleBox({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="choice relative flex">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={`${CARD} ${checked ? CARD_ON : CARD_OFF}`}>
        {label}
        {hint && <span className="text-[13px] font-normal text-mute">{hint}</span>}
      </span>
    </label>
  );
}

interface CheckProps {
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  indent?: boolean;
}

export function Check({ label, hint, checked, onChange, disabled, indent }: CheckProps) {
  return (
    <label className={`flex items-start gap-2.5 py-1 ${indent ? 'ml-7' : ''}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="check mt-px h-5 w-5 shrink-0"
      />
      <span className="min-w-0">
        {label}
        {hint && <Hint>{hint}</Hint>}
      </span>
    </label>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  disabled?: boolean;
  indent?: boolean;
}

export const signed = (value: number) => (value > 0 ? `+${value}` : String(value));
export const percent = (value: number) => `${value}%`;

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = String,
  disabled,
  indent,
}: SliderProps) {
  const id = useId();
  return (
    <div className={indent ? 'ml-7' : ''}>
      <div className="flex justify-between text-sm font-semibold">
        <label htmlFor={id}>{label}</label>
        <span aria-hidden="true" className="font-normal text-mute tabular-nums">
          {format(value)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--at': (value - min) / (max - min) } as CSSProperties}
        className="slider block h-7 w-full"
      />
    </div>
  );
}

const FIELD = 'h-10 w-full min-w-0 rounded-md border border-edge bg-panel px-3 text-[15px] text-ink disabled:text-mute';

interface SelectFieldProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
  hideLabel?: boolean;
  disabled?: boolean;
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  hideLabel,
  disabled,
}: SelectFieldProps<T>) {
  return (
    <label className="block min-w-0">
      <span className={hideLabel ? 'sr-only' : LABEL}>{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
        className={`${FIELD} text-ellipsis`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: ReactNode;
  maxLength?: number;
  disabled?: boolean;
  onEnter?: () => void;
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  maxLength,
  disabled,
  onEnter,
}: TextFieldProps) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onEnter?.();
        }}
        className={FIELD}
      />
      {hint && (
        <div id={`${id}-hint`} className="mt-1 break-words">
          <Hint>{hint}</Hint>
        </div>
      )}
    </div>
  );
}

/** A whole number. While it is being typed it may be empty or out of range; then nothing changes. */
export function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <label className="block min-w-0">
      <span className={LABEL}>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Math.round(Number(e.target.value));
          if (e.target.value && n >= min && n <= max) onChange(n);
        }}
        onBlur={() => {
          const n = Math.round(Number(text));
          const next = text && Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : value;
          setText(String(next));
          if (next !== value) onChange(next);
        }}
        className={FIELD}
      />
    </label>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: LucideIcon };

const BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-md border text-[15px] font-semibold disabled:border-off disabled:bg-off disabled:text-off-ink';

export function Button({ icon: Icon, className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`${BUTTON} min-h-10 border-edge bg-panel px-3.5 py-2 enabled:hover:border-chosen enabled:hover:bg-soft ${className}`}
    >
      {Icon && <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />}
      {children}
    </button>
  );
}

/** The one main action of a tool. */
export function MainButton({ icon: Icon, className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`${BUTTON} min-h-11 border-chosen bg-chosen px-5 py-2.5 font-bold text-chosen-ink enabled:hover:brightness-90 ${className}`}
    >
      {Icon && <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />}
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  className = '',
  filled,
  ...rest
}: Omit<ButtonProps, 'icon' | 'children'> & {
  icon: LucideIcon;
  label: string;
  filled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      {...rest}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-mute enabled:hover:bg-hover enabled:hover:text-ink disabled:opacity-35 lg:h-[34px] lg:w-[34px] ${className}`}
    >
      <Icon aria-hidden="true" className={`h-[18px] w-[18px] ${filled ? 'fill-current text-chosen' : ''}`} />
    </button>
  );
}

/**
 * For a bar whose button is replaced by another: when that takes the focus away, the new button
 * gets it, so the keyboard does not start again at the top of the page.
 */
export function useKeepFocus<T extends HTMLElement>(state: unknown) {
  const bar = useRef<T>(null);
  const last = useRef(state);
  useEffect(() => {
    if (last.current === state) return;
    last.current = state;
    if (document.activeElement === document.body) {
      bar.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    }
  }, [state]);
  return bar;
}

/** An action that reads like text. */
export function TextButton({ className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={`py-0.5 text-left font-semibold text-chosen underline underline-offset-[3px] disabled:no-underline disabled:opacity-60 ${className}`}
    />
  );
}

export function Note({ kind = 'info', children }: { kind?: 'info' | 'warning'; children: ReactNode }) {
  const Icon = kind === 'info' ? Info : TriangleAlert;
  return (
    <div
      className={`flex gap-2.5 rounded-md px-3.5 py-3 text-sm ${kind === 'info' ? 'bg-soft' : 'bg-warn text-warn-ink'}`}
    >
      <Icon aria-hidden="true" className="mt-px h-[18px] w-[18px] shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

/** Settings that are rarely needed: closed until asked for. */
export function Fold({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-t border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-sm py-3 text-left font-semibold"
      >
        <ChevronDown
          aria-hidden="true"
          className={`h-[18px] w-[18px] shrink-0 text-chosen ${open ? 'rotate-180' : ''}`}
        />
        <span>
          {title}
          {hint && <Hint>{hint}</Hint>}
        </span>
      </button>
      <div id={id} hidden={!open} className="space-y-4 pt-1 pb-4">
        {open && children}
      </div>
    </div>
  );
}

export function Progress({ label, value }: { label: string; value: number }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className="h-2.5 w-full overflow-hidden rounded-xs bg-hover"
    >
      <div className="h-full rounded-xs bg-chosen" style={{ width: `${value}%` }} />
    </div>
  );
}

/** A switch in a toolbar: words on a wide screen, only the sign on a small one. */
export function ToolToggle({
  icon: Icon,
  label,
  on,
  onChange,
}: {
  icon: LucideIcon;
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={() => onChange(!on)}
      className={`flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold lg:h-9 ${
        on ? 'bg-chosen text-chosen-ink' : 'bg-field hover:bg-hover'
      }`}
    >
      <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
      <span className="hidden whitespace-nowrap xl:inline">{label}</span>
    </button>
  );
}
