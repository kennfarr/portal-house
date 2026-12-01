import { memo } from 'react';

export type Facing = 'down' | 'up' | 'left' | 'right';

const HAIR = '#2f2a2b';
const SKIN = '#f1bea6';
const SHIRT = '#a9d4f0';
const SHIRT_SHADE = '#90c2e3';
const SHORTS = '#6b4a36';
const EYE = '#2a2526';

interface Props {
  facing: Facing;
  /** Walk-cycle frame, 0–3. 0 and 2 are the passing poses. */
  step: number;
  moving: boolean;
}

/**
 * The player, drawn with its feet at (0, 0), about 24 × 52 world units.
 * Blocky and flat to match the house: dark bob haircut, light-blue tee, brown shorts.
 */
export const Character = memo(function Character({ facing, step, moving }: Props) {
  const stride = moving ? [0, 1, 0, -1][step % 4]! : 0;
  const bob = moving && step % 2 === 1 ? -1 : 0;
  const side = facing === 'left' || facing === 'right';
  const flip = facing === 'left' ? -1 : 1;

  // legs: in front/back views they move up and down; in side views forward and back
  const legL = side ? { x: -5 + stride * 3, h: 9 } : { x: -6.5, h: 9 - Math.max(0, stride) * 2 };
  const legR = side ? { x: 1 - stride * 3, h: 9 } : { x: 1.5, h: 9 - Math.max(0, -stride) * 2 };

  return (
    <g>
      <ellipse cx={0} cy={0} rx={13} ry={4} fill="rgba(60,40,30,0.22)" />
      <g transform={`translate(0 ${bob})`}>
        {/* legs */}
        <rect x={legL.x} y={-11} width={5} height={legL.h + 1} rx={1} fill={SKIN} />
        <rect x={legR.x} y={-11} width={5} height={legR.h + 1} rx={1} fill={SKIN} />
        {/* shorts */}
        <rect x={-9} y={-18} width={18} height={8} rx={1.5} fill={SHORTS} />
        {/* shirt and arms */}
        <rect x={-11} y={-31} width={22} height={14} rx={2} fill={SHIRT} />
        <rect x={-11} y={-20} width={22} height={3} fill={SHIRT_SHADE} />
        {side ? (
          <rect x={-2 + stride * 3 * flip} y={-29} width={5} height={11} rx={2} fill={SKIN} />
        ) : (
          <>
            <rect x={-14} y={-30 + Math.max(0, -stride)} width={4} height={11} rx={2} fill={SKIN} />
            <rect x={10} y={-30 + Math.max(0, stride)} width={4} height={11} rx={2} fill={SKIN} />
          </>
        )}
        {/* head */}
        <g transform={side ? `scale(${flip} 1)` : undefined}>
          <rect x={-12} y={-54} width={24} height={24} rx={4} fill={HAIR} />
          {facing === 'down' && (
            <>
              <rect x={-8} y={-46} width={16} height={15} rx={2} fill={SKIN} />
              <rect x={-8} y={-47} width={16} height={4} fill={HAIR} />
              <rect x={-5} y={-40} width={2.6} height={4} fill={EYE} />
              <rect x={2.4} y={-40} width={2.6} height={4} fill={EYE} />
            </>
          )}
          {side && (
            <>
              <rect x={-1} y={-46} width={12} height={15} rx={2} fill={SKIN} />
              <rect x={-1} y={-47} width={12} height={4} fill={HAIR} />
              <rect x={5.5} y={-40} width={2.6} height={4} fill={EYE} />
            </>
          )}
          {facing === 'up' && <rect x={-12} y={-34} width={24} height={4} rx={1} fill="#262223" />}
        </g>
      </g>
    </g>
  );
});
