import type { RefObject } from 'react';
import { WORLD } from '@/game/world';
import { House } from '@/render/House';

const PAD = 12;
export const MINIMAP_VIEWBOX = `${-PAD} ${-PAD} ${WORLD.w + PAD * 2} ${WORLD.h + PAD * 2}`;

interface Props {
  dotRef: RefObject<SVGCircleElement | null>;
  viewRef: RefObject<SVGRectElement | null>;
  onOpenMap: () => void;
}

/** The floor plan in the top-right corner, with the camera frame and your position. */
export function Minimap({ dotRef, viewRef, onOpenMap }: Props) {
  return (
    <button type="button" className="minimap" onClick={onOpenMap} aria-label="Minimap. Click to open the full map" title="Open full map (3)">
      <svg viewBox={MINIMAP_VIEWBOX} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <House idPrefix="mini" variant="map" />
        <rect ref={viewRef} className="minimap-view" x={0} y={0} width={0} height={0} rx={8} />
        <circle ref={dotRef} className="minimap-dot" cx={0} cy={0} r={11} />
      </svg>
    </button>
  );
}
