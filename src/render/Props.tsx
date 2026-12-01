import type { ReactNode } from 'react';
import type { Prop } from '@/game/world';
import { C, STROKE } from './palette';

const BOOK_COLORS = ['#9bb58f', '#b3d1e8', '#c98b8b', '#ece0c6', '#a8c79a', '#c77d86', '#f1e4c6', '#9fc0de', '#c48080', '#e6d7b5'];

const box = (x: number, y: number, w: number, h: number, fill: string, rx = 4, sw = STROKE) => (
  <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={C.line} strokeWidth={sw} />
);

function Plant({ x, y, w, h, flowers }: { x: number; y: number; w: number; h: number; flowers?: boolean }) {
  const cx = x + w / 2;
  return (
    <g>
      <rect x={x + w * 0.25} y={y + h * 0.58} width={w * 0.5} height={h * 0.42} rx={2} fill={C.pot} />
      <circle cx={cx + w * 0.04} cy={y + h * 0.42} r={w * 0.46} fill={C.leaf} />
      <circle cx={cx - w * 0.14} cy={y + h * 0.3} r={w * 0.3} fill={C.leafLight} />
      {flowers && (
        <>
          <circle cx={cx + w * 0.18} cy={y + h * 0.3} r={2.6} fill="#f3c8d2" />
          <circle cx={cx - w * 0.2} cy={y + h * 0.5} r={2.4} fill="#f6e3a1" />
          <circle cx={cx + w * 0.05} cy={y + h * 0.6} r={2.2} fill="#f3c8d2" />
        </>
      )}
    </g>
  );
}

/** Draws one piece of furniture inside its rect. */
export function drawProp(p: Prop): ReactNode {
  const { x, y, w, h } = p.rect;
  const cx = x + w / 2;
  const cy = y + h / 2;
  switch (p.kind) {
    case 'rug':
      return <rect x={x} y={y} width={w} height={h} rx={12} fill={C.rug} />;
    case 'sofa':
      return (
        <g>
          {box(x, y, w, h, C.sky, 8)}
          <rect x={x + 3} y={y + 3} width={w - 6} height={13} rx={5} fill={C.skyDeep} />
          {box(x + w - 18, y + 4, 14, h - 8, C.sky, 5, 2)}
          {box(x + 4, y + 4, 14, h - 8, C.sky, 5, 2)}
        </g>
      );
    case 'coffeeTable':
      return (
        <g>
          {box(x, y, w, h, C.wood, 10)}
          {box(x + 16, y + 14, 32, 26, C.paper, 2, 2)}
          <circle cx={x + w - 26} cy={cy} r={9} fill={C.paper} stroke={C.line} strokeWidth={2} />
        </g>
      );
    case 'tvConsole':
      return (
        <g>
          {box(x, y + 12, w, h - 12, C.wood, 3)}
          {box(x + 14, y + 2, w - 28, 16, C.screen, 2)}
          <rect x={x + 18} y={y + 5} width={w * 0.25} height={3} rx={1.5} fill="#6f8792" />
        </g>
      );
    case 'gameConsole':
      return (
        <g>
          {box(x, y, w, h, '#ddd6cb', 4, 2)}
          <rect x={x + 6} y={y + 7} width={w - 12} height={h - 14} rx={5} fill={C.dark} />
          <circle cx={x + 12} cy={cy} r={2} fill="#8fd0a6" />
          <circle cx={x + w - 12} cy={cy} r={2} fill="#e48a96" />
        </g>
      );
    case 'wallFrame':
      return (
        <g>
          {box(x, y, w, h, C.wood, 2, 2)}
          <rect x={x + 2.5} y={y + 3} width={w - 5} height={h - 6} fill={C.paper} />
          <path d={`M${x + 3} ${y + h - 8} l${w / 2 - 1} -10 l${w / 2 - 3} 8`} fill="none" stroke={C.leaf} strokeWidth={2} />
        </g>
      );
    case 'bulletinBoard':
      return (
        <g>
          {box(x, y, w, h, '#c9a06e', 2, 2)}
          <rect x={x + 2} y={y + 5} width={w - 4} height={9} fill="#f3d76b" />
          <rect x={x + 2} y={y + 19} width={w - 4} height={9} fill={C.paper} />
          <rect x={x + 2} y={y + 33} width={w - 4} height={9} fill="#a9d4ef" />
        </g>
      );
    case 'plant':
      return <Plant x={x} y={y} w={w} h={h} />;
    case 'habitPlant':
      return <Plant x={x} y={y} w={w} h={h} flowers />;
    case 'bookshelf': {
      const n = 18;
      const bw = (w - 16) / n;
      return (
        <g>
          {box(x, y, w, h, C.wood, 3)}
          {Array.from({ length: n }, (_, i) => (
            <rect
              key={i}
              x={x + 8 + i * bw + 1}
              y={y + 7 + (i % 3 === 1 ? 3 : 0)}
              width={bw - 2.5}
              height={h - 14 - (i % 3 === 1 ? 3 : 0)}
              fill={BOOK_COLORS[i % BOOK_COLORS.length]}
            />
          ))}
        </g>
      );
    }
    case 'armchair':
      return (
        <g>
          {box(x, y, w, h, C.sage, 9)}
          <rect x={x + 8} y={y + 10} width={w - 16} height={h - 18} rx={6} fill={C.sageLight} />
        </g>
      );
    case 'writingDesk':
      return (
        <g>
          <circle cx={cx} cy={cy} r={w / 2} fill={C.wood} stroke={C.line} strokeWidth={STROKE} />
          <rect x={cx - 12} y={cy - 9} width={22} height={17} rx={1.5} fill={C.paper} stroke={C.line} strokeWidth={1.5} transform={`rotate(-12 ${cx} ${cy})`} />
          <line x1={cx + 8} y1={cy + 6} x2={cx + 17} y2={cy - 6} stroke="#5b7f9a" strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );
    case 'photoAlbum':
      return (
        <g>
          {box(x, y, w, h, C.woodLight, 3, 2)}
          <rect x={x + 5} y={y + 4} width={w - 10} height={h - 8} rx={2} fill="#c98b8b" stroke={C.line} strokeWidth={1.5} />
          <rect x={cx - 6} y={cy - 5} width={12} height={10} fill={C.paper} />
        </g>
      );
    case 'archiveCabinet':
      return (
        <g>
          {box(x, y, w, h, '#b9ab92', 3)}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <line x1={x + 3} x2={x + w - 3} y1={y + (h / 3) * (i + 1)} y2={y + (h / 3) * (i + 1)} stroke={C.line} strokeWidth={1.5} />
              <rect x={cx - 5} y={y + (h / 3) * i + h / 6 - 2} width={10} height={4} rx={2} fill={C.line} />
            </g>
          ))}
        </g>
      );
    case 'mailbox':
      return (
        <g>
          <rect x={cx - 3} y={y + h * 0.55} width={6} height={h * 0.45} fill={C.wood} />
          {box(x, y, w, h * 0.6, '#c96a5c', 7, 2)}
          <rect x={x + 6} y={y + h * 0.22} width={w - 12} height={3} rx={1.5} fill={C.line} />
          <rect x={x + w - 4} y={y + 2} width={3} height={9} fill="#f3d76b" />
        </g>
      );
    case 'desk':
    case 'counter':
    case 'workbench':
      return box(x, y, w, h, C.wood, 4);
    case 'computer':
      return (
        <g>
          {box(x, y, w, h - 6, C.screen, 3)}
          <rect x={x + 5} y={y + 5} width={w * 0.45} height={4} rx={2} fill="#6f8792" />
          <rect x={x + 8} y={y + h - 4} width={w - 16} height={5} rx={2} fill="#ddd6cb" stroke={C.line} strokeWidth={1} />
        </g>
      );
    case 'planner':
      return (
        <g>
          {box(x, y, w, h, C.paper, 2, 2)}
          {[0, 1, 2].map((i) => (
            <line key={i} x1={x + 6} x2={x + w - 6} y1={y + 8 + i * 6} y2={y + 8 + i * 6} stroke="#c9b79c" strokeWidth={1.5} />
          ))}
        </g>
      );
    case 'officeChair':
      return (
        <g>
          {box(x, y, w, h, C.sage, 7)}
          <rect x={x + 6} y={y + 6} width={w - 12} height={8} rx={4} fill={C.sageLight} />
        </g>
      );
    case 'calendar':
      return (
        <g>
          {box(x, y, w, h, C.paper, 2, 2)}
          <rect x={x + 1} y={y + 1} width={w - 2} height={6} fill="#d77b6e" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={x + 3 + c * 4.3} y={y + 10 + r * 4} width={2.4} height={2.4} fill="#b9a68a" />),
          )}
        </g>
      );
    case 'stickyNotes':
      return (
        <g>
          {box(x, y, w, h, '#c9b79c', 3)}
          <rect x={x + 4} y={y + 4} width={11} height={11} fill="#f3d76b" transform={`rotate(-6 ${x + 9} ${y + 9})`} />
          <rect x={x + 17} y={y + 6} width={11} height={11} fill="#f4a9a0" transform={`rotate(5 ${x + 22} ${y + 11})`} />
          <rect x={x + 10} y={y + 14} width={11} height={11} fill="#a9d4ef" />
        </g>
      );
    case 'whiteboard':
      return (
        <g>
          {box(x, y, w, h, '#fbfaf6', 2, 2)}
          <path d={`M${x + 3} ${y + 10} l4 4 M${x + 3} ${y + 22} h4 M${x + 3} ${y + 32} l4 -3`} stroke="#5b8ab8" strokeWidth={1.5} />
          <path d={`M${x + 3} ${y + 44} h4`} stroke="#d77b6e" strokeWidth={1.5} />
        </g>
      );
    case 'cashRegister':
      return (
        <g>
          {box(x, y, w, h, '#7d8a8f', 4, 2)}
          <rect x={x + 5} y={y + 4} width={w - 10} height={8} rx={2} fill="#b8e3b1" />
          {[0, 1].map((r) =>
            [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={x + 6 + c * 8.5} y={y + 16 + r * 7} width={6} height={4.5} rx={1} fill="#e7e1d6" />),
          )}
        </g>
      );
    case 'ledger':
      return (
        <g>
          {box(x, y, w, h, '#6f8f6a', 2, 2)}
          <rect x={x + 3} y={y + 2.5} width={w / 2 - 3.5} height={h - 5} fill={C.paper} />
          <rect x={cx + 0.5} y={y + 2.5} width={w / 2 - 3.5} height={h - 5} fill={C.paper} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <line x1={x + 6} x2={cx - 3} y1={y + 8 + i * 5} y2={y + 8 + i * 5} stroke="#c9b79c" strokeWidth={1.2} />
              <line x1={cx + 3} x2={x + w - 6} y1={y + 8 + i * 5} y2={y + 8 + i * 5} stroke="#c9b79c" strokeWidth={1.2} />
            </g>
          ))}
        </g>
      );
    case 'safe':
      return (
        <g>
          {box(x, y, w, h, '#6c716e', 5)}
          <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx={3} fill="#626765" stroke="#545957" strokeWidth={1.5} />
          <circle cx={cx + 2} cy={cy} r={12} fill="#b9c6cc" stroke={C.line} strokeWidth={2.5} />
          <line x1={cx + 2} y1={cy} x2={cx + 2} y2={cy - 8} stroke={C.line} strokeWidth={2} />
          <rect x={x + 8} y={cy - 8} width={4} height={16} rx={2} fill="#b9c6cc" />
        </g>
      );
    case 'piggyBank':
      return (
        <g>
          {box(x, y + h - 10, w, 10, C.woodLight, 2, 2)}
          <ellipse cx={cx} cy={y + h * 0.45} rx={w * 0.38} ry={h * 0.34} fill="#f0a8b8" stroke={C.line} strokeWidth={2} />
          <path d={`M${cx - 6} ${y + 5} l3 -5 l3 5`} fill="#f0a8b8" stroke={C.line} strokeWidth={1.5} />
          <ellipse cx={cx + w * 0.36} cy={y + h * 0.48} rx={4} ry={3.5} fill="#f7c3cf" stroke={C.line} strokeWidth={1.5} />
          <rect x={cx - 5} y={y + h * 0.2} width={10} height={2.5} rx={1} fill={C.line} />
          <circle cx={cx + 6} cy={y + h * 0.4} r={1.5} fill={C.line} />
        </g>
      );
    case 'treadmill':
      return (
        <g>
          {box(x, y, w, h, C.metal, 6)}
          <rect x={x + 8} y={y + 18} width={w - 16} height={h - 26} rx={3} fill={C.dark} stroke={C.line} strokeWidth={2} />
          <rect x={x + 10} y={y + 5} width={w - 20} height={7} rx={2} fill="#9fc3a0" />
        </g>
      );
    case 'dumbbellRack':
      return (
        <g>
          {box(x, y, w, h, '#666d6b', 3)}
          {[0, 1, 2].map((i) => {
            const dx = x + 10 + i * ((w - 20) / 2);
            return (
              <g key={i}>
                <rect x={dx - 2} y={y + 8} width={4} height={h - 16} fill={C.dark} />
                <rect x={dx - 6} y={y + 6} width={12} height={5} rx={1.5} fill={C.dark} />
                <rect x={dx - 6} y={y + h - 11} width={12} height={5} rx={1.5} fill={C.dark} />
              </g>
            );
          })}
        </g>
      );
    case 'trainingBoard':
      return (
        <g>
          {box(x, y, w, h, '#3f5b4b', 2, 2)}
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={x + 2.5} x2={x + w - 2.5} y1={y + 9 + i * 11} y2={y + 9 + i * 11} stroke="#e9efe6" strokeWidth={1.4} />
          ))}
        </g>
      );
    case 'bench':
      return (
        <g>
          {box(x, y, w, h, C.sky, 6)}
          <rect x={x + 6} y={y + 6} width={w - 12} height={16} rx={4} fill={C.skyDeep} />
        </g>
      );
    case 'clipboard':
      return (
        <g>
          {box(x, y, w, h, C.woodLight, 3, 2)}
          <rect x={x + 4} y={y + 6} width={w - 8} height={h - 10} rx={1} fill={C.paper} />
          <rect x={cx - 5} y={y + 2} width={10} height={6} rx={2} fill="#8b949a" stroke={C.line} strokeWidth={1} />
          {[0, 1, 2].map((i) => (
            <line key={i} x1={x + 7} x2={x + w - 7} y1={y + 14 + i * 5} y2={y + 14 + i * 5} stroke="#c9b79c" strokeWidth={1.3} />
          ))}
        </g>
      );
    case 'medicineCabinet':
      return (
        <g>
          {box(x, y, w, h, '#f6f1e7', 7)}
          <rect x={cx - 5} y={cy - 17} width={10} height={34} rx={1} fill="#8fae84" />
          <rect x={cx - 17} y={cy - 5} width={34} height={10} rx={1} fill="#8fae84" />
        </g>
      );
    case 'mirror':
      return (
        <g>
          {box(x, y, w, h, C.wood, 3)}
          <ellipse cx={cx} cy={cy - 2} rx={w * 0.3} ry={h * 0.32} fill="#d4e8f1" stroke={C.line} strokeWidth={2} />
          <path d={`M${cx - 7} ${cy - 6} l6 -6`} stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case 'notebook':
      return (
        <g>
          <circle cx={cx} cy={cy} r={w / 2} fill="#d9c7e4" stroke={C.line} strokeWidth={2} />
          <rect x={cx - 7} y={cy - 9} width={15} height={18} rx={1.5} fill={C.paper} stroke={C.line} strokeWidth={1.5} />
          {[0, 1, 2].map((i) => (
            <line key={i} x1={cx - 3} x2={cx + 5} y1={cy - 4 + i * 4} y2={cy - 4 + i * 4} stroke="#c9b79c" strokeWidth={1.2} />
          ))}
        </g>
      );
    case 'drawingTablet':
      return (
        <g>
          {box(x, y, w, h, C.screen, 3, 2)}
          <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} fill="#8fb0b8" />
          <rect x={x + 9} y={y + 9} width={5} height={5} fill="#e48a96" />
          <rect x={x + 14} y={y + 9} width={5} height={5} fill="#f3d76b" />
          <rect x={x + 14} y={y + 14} width={5} height={5} fill="#e48a96" />
        </g>
      );
    case 'paintStation':
      return (
        <g>
          {box(x, y, w, h, C.woodLight, 3, 2)}
          <ellipse cx={cx} cy={cy} rx={w * 0.38} ry={h * 0.32} fill="#efe3c8" stroke={C.line} strokeWidth={1.5} />
          <circle cx={cx - 5} cy={cy - 7} r={3} fill="#e48a96" />
          <circle cx={cx + 5} cy={cy - 5} r={3} fill="#5b8ab8" />
          <circle cx={cx - 4} cy={cy + 4} r={3} fill="#8fae84" />
          <circle cx={cx + 5} cy={cy + 7} r={3} fill="#f3d76b" />
        </g>
      );
    case 'typewriter':
      return (
        <g>
          {box(x, y, w, h, C.wood, 3)}
          <rect x={x + 9} y={y + 2} width={w - 18} height={8} fill={C.paper} stroke={C.line} strokeWidth={1.2} />
          <rect x={x + 6} y={y + 9} width={w - 12} height={h - 13} rx={3} fill="#4a5559" />
          {[0, 1].map((r) =>
            [0, 1, 2, 3, 4].map((c) => <circle key={`${r}${c}`} cx={x + 11 + c * 5.5} cy={y + 15 + r * 5} r={1.4} fill="#e7e1d6" />),
          )}
        </g>
      );
    case 'terminal':
      return (
        <g>
          {box(x, y, w, h, C.wood, 3)}
          {box(x + 6, y + 3, w - 12, h - 9, '#2f3b36', 2, 2)}
          {[0, 1, 2].map((i) => (
            <rect key={i} x={x + 10} y={y + 7 + i * 4.5} width={(w - 22) * (i === 1 ? 0.6 : 0.85)} height={2} fill="#7ccf8a" />
          ))}
        </g>
      );
    case 'arcadeCabinet':
    case 'arcadeCabinetSoon': {
      const body = p.kind === 'arcadeCabinet' ? C.pink : '#93b3d6';
      return (
        <g>
          {box(x, y, w, h, body, 4)}
          <rect x={x + 7} y={y + 5} width={w - 14} height={h * 0.5} rx={2} fill="#4a3d47" stroke={C.line} strokeWidth={1.5} />
          {p.kind === 'arcadeCabinet' ? (
            <>
              <rect x={x + 11} y={y + 9} width={5} height={5} fill="#cfd6d0" />
              <rect x={x + 17} y={y + 9} width={5} height={5} fill="#e48a96" />
              <rect x={x + 23} y={y + 15} width={5} height={5} fill="#cfd6d0" />
            </>
          ) : (
            <text x={cx} y={y + 19} textAnchor="middle" fontSize={11} fontWeight={800} fill="#cfe0f3">?</text>
          )}
          <circle cx={x + 13} cy={y + h - 9} r={3} fill="#f3d76b" stroke={C.line} strokeWidth={1} />
          <circle cx={x + w - 13} cy={y + h - 9} r={3} fill="#8fd0a6" stroke={C.line} strokeWidth={1} />
        </g>
      );
    }
    case 'puzzleTable':
      return (
        <g>
          {box(x, y, w, h, C.wood, 4)}
          <rect x={cx - 11} y={cy - 11} width={22} height={22} fill={C.paper} stroke={C.line} strokeWidth={1.5} />
          <path d={`M${cx - 4} ${cy - 11} v22 M${cx + 4} ${cy - 11} v22 M${cx - 11} ${cy - 4} h22 M${cx - 11} ${cy + 4} h22`} stroke="#c9b79c" strokeWidth={1} />
        </g>
      );
    case 'doormat':
      return <rect x={x} y={y} width={w} height={h} rx={4} fill={C.rug} />;
  }
}
