import { memo } from 'react';
import { DOORS, FUTURE_ZONES, PROPS, ROOMS, WALLS, WINDOWS, WORLD, type FloorStyle } from '@/game/world';
import { drawProp } from './Props';
import { C } from './palette';

interface Props {
  /** Unique per <svg>, so pattern ids never clash between the game view and the minimap. */
  idPrefix: string;
  /** 'detail' is the gameplay view; 'map' is the floor-plan look used by the minimap. */
  variant: 'detail' | 'map';
  /** Room names as floor text (gameplay) or as pills (floor plan). Defaults by variant. */
  labelStyle?: 'text' | 'pill';
}

const PATTERN_LINE: Record<Exclude<FloorStyle, 'plain'>, string> = {
  tile: C.tileLine,
  plank: C.plankLine,
  gymTile: C.gymLine,
};

function Patterns({ idPrefix }: { idPrefix: string }) {
  return (
    <defs>
      <pattern id={`${idPrefix}-tile`} width={26} height={26} patternUnits="userSpaceOnUse">
        <path d="M26 0 H0 V26" fill="none" stroke={PATTERN_LINE.tile} strokeWidth={1.2} />
      </pattern>
      <pattern id={`${idPrefix}-gymTile`} width={22} height={22} patternUnits="userSpaceOnUse">
        <path d="M22 0 H0 V22" fill="none" stroke={PATTERN_LINE.gymTile} strokeWidth={1.1} />
      </pattern>
      <pattern id={`${idPrefix}-plank`} width={26} height={52} patternUnits="userSpaceOnUse">
        <path d="M0 0 V52 M13 0 V52 M0 20 H13 M13 44 H26" fill="none" stroke={PATTERN_LINE.plank} strokeWidth={1.1} />
      </pattern>
    </defs>
  );
}

function Label({ x, y, text, pill }: { x: number; y: number; text: string; pill: boolean }) {
  const w = Math.max(64, text.length * 10.5 + 34);
  if (!pill) {
    return (
      <text x={x} y={y + 6} textAnchor="middle" fontSize={17} fontWeight={800} fill={C.labelText} opacity={0.9}>
        {text}
      </text>
    );
  }
  return (
    <g>
      <rect x={x - w / 2} y={y - 13} width={w} height={26} rx={5} fill={C.label} opacity={0.95} />
      <text x={x} y={y + 6} textAnchor="middle" fontSize={17} fontWeight={800} fill={C.labelText}>
        {text}
      </text>
    </g>
  );
}

/** The whole house as SVG in world units. Static: the camera moves, not the house. */
export const House = memo(function House({ idPrefix, variant, labelStyle }: Props) {
  const detail = variant === 'detail';
  const pill = (labelStyle ?? (detail ? 'text' : 'pill')) === 'pill';
  return (
    <g fontFamily="var(--font-ui)">
      <Patterns idPrefix={idPrefix} />

      {/* ground and the dashed plots for future rooms */}
      <rect x={-2000} y={-2000} width={WORLD.w + 4000} height={WORLD.h + 4000} fill={C.ground} />
      {FUTURE_ZONES.map((z) => (
        <g key={z.d}>
          <path d={z.d} fill="none" stroke={C.dashed} strokeWidth={2.5} strokeDasharray="8 6" />
          {z.label.map((line, i) => (
            <text key={line} x={z.at.x} y={z.at.y + i * 20} textAnchor="middle" fontSize={15} fill="#5f7557">
              {line}
            </text>
          ))}
        </g>
      ))}

      {/* floors */}
      {ROOMS.flatMap((room) =>
        room.floors.map((f, i) => (
          <g key={`${room.id}-${i}`}>
            <rect x={f.rect.x} y={f.rect.y} width={f.rect.w} height={f.rect.h} fill={f.fill} />
            {f.style !== 'plain' && (
              <rect x={f.rect.x} y={f.rect.y} width={f.rect.w} height={f.rect.h} fill={`url(#${idPrefix}-${f.style})`} />
            )}
          </g>
        )),
      )}

      {/* furniture */}
      {PROPS.map((p) => (
        <g key={p.id} data-item={p.item} className={p.item ? 'house-item' : undefined}>
          {drawProp(p)}
          {p.item && (
            <rect x={p.rect.x - 4} y={p.rect.y - 4} width={p.rect.w + 8} height={p.rect.h + 8} fill="transparent" />
          )}
        </g>
      ))}

      {/* walls, doorways, windows */}
      {DOORS.map((d, i) => (
        <rect key={`d${i}`} x={d.rect.x} y={d.rect.y} width={d.rect.w} height={d.rect.h} fill={d.front ? C.doorFront : C.door} />
      ))}
      {WALLS.map((w, i) => (
        <rect key={`w${i}`} x={w.x} y={w.y} width={w.w} height={w.h} fill={C.wall} />
      ))}
      {detail &&
        WINDOWS.map((w, i) => {
          const horizontal = w.w > w.h;
          return (
            <g key={`win${i}`}>
              <rect x={w.x} y={w.y} width={w.w} height={w.h} fill={C.window} stroke="#5e4637" strokeWidth={1.5} />
              {horizontal ? (
                <rect x={w.x + w.w / 2 - 1.5} y={w.y} width={3} height={w.h} fill="#f7f3ea" />
              ) : (
                <rect x={w.x} y={w.y + w.h / 2 - 1.5} width={w.w} height={3} fill="#f7f3ea" />
              )}
            </g>
          );
        })}

      {/* room names */}
      {ROOMS.filter((r) => r.showLabel !== false).map((r) => (
        <Label key={r.id} x={r.labelAt.x} y={r.labelAt.y} text={r.label} pill={pill} />
      ))}
    </g>
  );
});
