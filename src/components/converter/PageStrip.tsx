import { memo } from 'react';
import type { PageItem } from '../../types/converter';
import { SideTitle } from '../ui/layout';

interface PageStripProps {
  pages: PageItem[];
  activePageId: string | undefined;
  onShow: (pageId: string) => void;
  /** All pages are on the table already; on a phone once is enough. */
  repeated: boolean;
}

/** Small pictures of all pages, for choosing the one on the table. */
export const PageStrip = memo(function PageStrip({
  pages,
  activePageId,
  onShow,
  repeated,
}: PageStripProps) {
  return (
    <section className={`mt-4 ${repeated ? 'max-lg:hidden' : ''}`}>
      <SideTitle note={`${pages.filter((p) => p.included).length} of ${pages.length}`}>Pages</SideTitle>
      <ol className="flex gap-2 overflow-x-auto p-1 lg:-mx-1 lg:grid lg:grid-cols-2 lg:overflow-visible lg:max-xl:grid-cols-1">
        {pages.map((page, i) => {
          const active = page.id === activePageId;
          return (
            <li key={page.id} className="strip-page w-[72px] shrink-0 lg:w-auto">
              <button
                type="button"
                aria-label={`Show page ${i + 1}`}
                aria-current={active || undefined}
                onClick={() => onShow(page.id)}
                className={`w-full rounded-sm p-1 text-center text-[13px] ${
                  active ? 'bg-chosen font-semibold text-chosen-ink' : 'text-mute hover:bg-hover'
                }`}
              >
                <img
                  src={page.thumbnailUrl}
                  alt=""
                  decoding="async"
                  style={{ rotate: `${page.extraRotation}deg` }}
                  className={`block h-20 w-full rounded-xs bg-white object-contain grayscale lg:h-28 ${page.included ? '' : 'opacity-30'}`}
                />
                {i + 1}
                {page.isCover && <span className="hidden lg:inline">, cover</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
});
