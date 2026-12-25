import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bookmark, RotateCw } from 'lucide-react';
import { memo, useMemo, useRef, useState, type DragEvent, type RefObject } from 'react';
import type { PageActions } from '../../hooks/useDocuments';
import { parsePageRange } from '../../lib/fileIntake';
import { pageCuts } from '../../lib/pageCounts';
import type { ConversionSettings, OrientationMode, PageItem } from '../../types/converter';
import { Button, Check, Choice, IconButton, TextField } from '../ui/controls';

/** Keep a range, all or none. */
export function PagePicker({ count, unit, actions }: { count: number; unit: string; actions: PageActions }) {
  const [range, setRange] = useState('');
  const [problem, setProblem] = useState(false);
  const apply = () => {
    const numbers = parsePageRange(range, count);
    setProblem(numbers.size === 0);
    if (numbers.size > 0) actions.keepOnly(numbers);
  };
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="w-36">
        <TextField
          label={`Keep only ${unit}s`}
          placeholder="1-10, 15"
          value={range}
          onChange={setRange}
          onEnter={apply}
        />
      </div>
      <Button onClick={apply}>Apply</Button>
      <Button onClick={() => actions.keepAll(true)}>Keep all</Button>
      <Button onClick={() => actions.keepAll(false)}>Keep none</Button>
      <p role="status" className="w-full text-sm text-bad empty:hidden">
        {problem ? `Type ${unit} numbers from 1 to ${count}, such as 1-3, 5.` : ''}
      </p>
    </div>
  );
}

interface PageCardProps {
  page: PageItem;
  index: number;
  last: boolean;
  active: boolean;
  /** Width / height of the reader's screen, as shown in the grid. */
  ratio: number;
  settings: ConversionSettings;
  actions: PageActions;
  dragged: RefObject<number | null>;
}

const PageCard = memo(function PageCard({
  page,
  index,
  last,
  active,
  ratio,
  settings,
  actions,
  dragged,
}: PageCardProps) {
  const cuts = useMemo(() => pageCuts(page, settings), [page, settings]);
  const turned = page.extraRotation % 180 !== 0;
  const width = turned ? page.height : page.width;
  const height = turned ? page.width : page.height;
  const n = index + 1;

  return (
    <li
      draggable
      onDragStart={() => (dragged.current = index)}
      onDragEnd={() => (dragged.current = null)}
      onDragOver={(e: DragEvent) => {
        if (dragged.current !== null) e.preventDefault();
      }}
      onDrop={() => {
        if (dragged.current !== null) actions.move(dragged.current, index);
        dragged.current = null;
      }}
      className="page-card flex flex-col p-1"
    >
      <button
        type="button"
        aria-label={`Show page ${n}`}
        aria-current={active || undefined}
        onClick={() => actions.show(page.id)}
        style={{ aspectRatio: ratio }}
        className={`flex w-full items-center justify-center overflow-hidden rounded-xs border border-edge bg-white ${
          active ? 'ring-3 ring-chosen' : ''
        }`}
      >
        <span
          style={{ aspectRatio: width / height, [width / height > ratio ? 'width' : 'height']: '100%' }}
          className="relative block overflow-hidden"
        >
          <img
            src={page.thumbnailUrl}
            alt=""
            decoding="async"
            draggable={false}
            style={{
              width: turned ? `${(height / width) * 100}%` : '100%',
              transform: `translate(-50%, -50%) rotate(${page.extraRotation}deg)`,
            }}
            className={`absolute top-1/2 left-1/2 max-w-none grayscale ${page.included ? '' : 'opacity-30'}`}
          />
          {page.included &&
            cuts.length > 1 &&
            cuts.map((cut) => (
              <span
                key={cut.sliceNumber}
                style={{
                  left: `${cut.x * 100}%`,
                  top: `${cut.y * 100}%`,
                  width: `${cut.w * 100}%`,
                  height: `${cut.h * 100}%`,
                }}
                className="absolute border-2 border-dashed border-black outline-1 -outline-offset-3 outline-white"
              >
                <span className="absolute top-0.5 left-0.5 bg-black px-1 py-0.5 text-xs leading-none font-semibold text-white">
                  {cut.sliceNumber}
                </span>
              </span>
            ))}
        </span>
      </button>
      <Check
        label={
          <span className="text-sm">
            <span className="sr-only">Keep page </span>
            {n}
            {page.isCover && <span className="text-mute"> Cover</span>}
            {cuts.length > 1 && <span className="text-mute"> {cuts.length} parts</span>}
            {page.chapterTitle && <span className="block text-mute">{page.chapterTitle}</span>}
          </span>
        }
        checked={page.included}
        onChange={(on) => actions.keep(page.id, on)}
      />
      <div className="-ml-2 flex">
        <IconButton
          icon={ArrowLeft}
          label={`Move page ${n} earlier`}
          disabled={index === 0}
          onClick={() => actions.move(index, index - 1)}
        />
        <IconButton
          icon={ArrowRight}
          label={`Move page ${n} later`}
          disabled={last}
          onClick={() => actions.move(index, index + 1)}
        />
        <IconButton icon={RotateCw} label={`Turn page ${n}`} onClick={() => actions.turn(page.id)} />
        <IconButton
          icon={Bookmark}
          label={`Use page ${n} as the cover`}
          aria-pressed={page.isCover}
          filled={page.isCover}
          onClick={() => actions.setCover(page.id)}
        />
      </div>
    </li>
  );
});

interface PageGridProps {
  pages: PageItem[];
  activePageId: string | undefined;
  settings: ConversionSettings;
  /** Screen of the reader held upright: width / height. */
  uprightRatio: number;
  actions: PageActions;
}

/** All pages: choose, order, turn, set the cover, and see where pages are cut. */
export function PageGrid({ pages, activePageId, settings, uprightRatio, actions }: PageGridProps) {
  const [view, setView] = useState<OrientationMode>(settings.orientation);
  const dragged = useRef<number | null>(null);
  const ratio = view === 'portrait' ? uprightRatio : 1 / uprightRatio;
  return (
    <div className="min-h-0 flex-1 bg-panel p-4 text-ink lg:overflow-y-auto">
      <div className="mb-3 flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="w-52">
          <Choice<OrientationMode>
            label="Show the reader"
            value={view}
            onChange={setView}
            options={[
              { value: 'portrait', label: 'Upright' },
              { value: 'landscape', label: 'On its side' },
            ]}
          />
        </div>
        <PagePicker count={pages.length} unit="page" actions={actions} />
      </div>
      <p className="mb-2 text-sm text-mute">
        Dashed lines show where a page is cut; the numbers show the reading order. Drag a page, or use its
        arrows, to move it.
      </p>
      <ul
        className={`grid gap-2 ${
          view === 'portrait'
            ? 'grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]'
            : 'grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]'
        }`}
      >
        {pages.map((page, i) => (
          <PageCard
            key={page.id}
            page={page}
            index={i}
            last={i === pages.length - 1}
            active={page.id === activePageId}
            ratio={ratio}
            settings={settings}
            actions={actions}
            dragged={dragged}
          />
        ))}
      </ul>
    </div>
  );
}

/** A text book has chapters instead of pages. */
export function ChapterList({ pages, actions }: { pages: PageItem[]; actions: PageActions }) {
  return (
    <ol className="mt-4">
      {pages.map((page, i) => (
        <li key={page.id} className="flex items-center border-t border-line">
          <div className={`min-w-0 flex-1 ${page.included ? '' : 'text-mute line-through'}`}>
            <Check
              label={`${i + 1}. ${page.label}`}
              checked={page.included}
              onChange={(on) => actions.keep(page.id, on)}
            />
          </div>
          <IconButton
            icon={ArrowUp}
            label={`Move “${page.label}” up`}
            disabled={i === 0}
            onClick={() => actions.move(i, i - 1)}
          />
          <IconButton
            icon={ArrowDown}
            label={`Move “${page.label}” down`}
            disabled={i === pages.length - 1}
            onClick={() => actions.move(i, i + 1)}
          />
        </li>
      ))}
    </ol>
  );
}
