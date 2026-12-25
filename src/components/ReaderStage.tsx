import type { CSSProperties, PointerEventHandler, ReactNode, Ref } from 'react';

/** On a phone the page itself needs the room; the frame can still be switched on. */
export const hasRoomForFrame = () => window.matchMedia('(min-width: 64rem)').matches;

interface ReaderStageProps {
  /** Pixels of the reader's screen. */
  width: number;
  height: number;
  framed: boolean;
  realSize: boolean;
  /** Put on the screen itself, for dragging a picture on it. */
  screenRef?: Ref<HTMLDivElement>;
  screenClass?: string;
  onPointerDown?: PointerEventHandler<HTMLDivElement>;
  onPointerMove?: PointerEventHandler<HTMLDivElement>;
  onPointerUp?: PointerEventHandler<HTMLDivElement>;
  children: ReactNode;
}

/** The e-reader on the table, with the true shape of its screen. The screen is white paper in both themes. */
export function ReaderStage({
  width,
  height,
  framed,
  realSize,
  screenRef,
  screenClass = '',
  onPointerDown,
  onPointerMove,
  onPointerUp,
  children,
}: ReaderStageProps) {
  const style = { '--ratio': width / height, '--pixels': `${width}px` } as CSSProperties;
  return (
    <div className="min-h-0 flex-1 p-2.5 lg:p-[18px]">
      <div className="stage h-full w-full" tabIndex={realSize ? 0 : undefined}>
        <div className={`stage-reader ${framed ? 'framed' : ''} ${realSize ? 'real-size' : ''}`} style={style}>
          <div
            ref={screenRef}
            className={`stage-screen ${screenClass}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
