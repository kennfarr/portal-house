/**
 * The house: every room, wall, doorway, window and piece of furniture.
 *
 * Coordinates are "world units" taken straight from the floor-plan artwork
 * (the plan is 760 × 712 units). The same data drives the gameplay camera,
 * the minimap, collisions and room detection, so moving a prop here moves it
 * everywhere.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });

export const WORLD = { w: 760, h: 712 } as const;

/** Wall thickness. Walls are described by their centre line. */
export const WALL = 10;

export type RoomId =
  | 'lounge'
  | 'office'
  | 'library'
  | 'treasury'
  | 'wellness'
  | 'gym'
  | 'workshop'
  | 'arcade'
  | 'foyer'
  | 'hall';

export type FloorStyle = 'tile' | 'plank' | 'gymTile' | 'plain';

export interface Floor {
  rect: Rect;
  fill: string;
  style: FloorStyle;
}

export interface Room {
  id: RoomId;
  /** Short name used on the map label. */
  label: string;
  /** Full name shown in the header. */
  name: string;
  tagline: string;
  floors: Floor[];
  /** Centre of the name label on the map. */
  labelAt: { x: number; y: number };
  /** Rooms without a label (the hallway) are hidden from the map. */
  showLabel?: boolean;
}

const TAN = '#e8caa2';
const CREAM = '#e7d8b9';
const SAGE = '#bcc2a8';
const BEIGE = '#eadcc3';

export const ROOMS: Room[] = [
  {
    id: 'lounge',
    label: 'Lounge',
    name: 'Lounge',
    tagline: 'Your default spawn point and entertainment space.',
    floors: [
      { rect: rect(248, 220, 250, 297), fill: TAN, style: 'tile' },
      { rect: rect(202, 288, 46, 229), fill: TAN, style: 'tile' },
      { rect: rect(498, 273, 59, 244), fill: TAN, style: 'tile' },
    ],
    labelAt: { x: 379, y: 432 },
  },
  {
    id: 'office',
    label: 'Office',
    name: 'Office',
    tagline: 'Everything related to work and responsibilities.',
    floors: [{ rect: rect(45, 102, 203, 186), fill: TAN, style: 'tile' }],
    labelAt: { x: 146, y: 247 },
  },
  {
    id: 'library',
    label: 'Library',
    name: 'Memory Library',
    tagline: 'A space dedicated to things you want to remember.',
    floors: [{ rect: rect(248, 35, 250, 185), fill: TAN, style: 'plank' }],
    labelAt: { x: 377, y: 191 },
  },
  {
    id: 'treasury',
    label: 'Treasury',
    name: 'Treasury',
    tagline: 'Home of Chaching. 💸',
    floors: [{ rect: rect(498, 93, 204, 180), fill: CREAM, style: 'plain' }],
    labelAt: { x: 596, y: 249 },
  },
  {
    id: 'wellness',
    label: 'Wellness',
    name: 'Wellness Room',
    tagline: 'A quieter space for personal care.',
    floors: [{ rect: rect(25, 288, 177, 127), fill: '#dfe5d5', style: 'plain' }],
    labelAt: { x: 120, y: 392 },
  },
  {
    id: 'gym',
    label: 'Gym',
    name: 'Gym',
    tagline: 'Your personal fitness headquarters.',
    floors: [{ rect: rect(557, 273, 183, 244), fill: '#aab2a9', style: 'gymTile' }],
    labelAt: { x: 648, y: 490 },
  },
  {
    id: 'workshop',
    label: 'Workshop',
    name: 'Workshop',
    tagline: 'Your little collection of useful tools.',
    floors: [
      { rect: rect(25, 415, 177, 102), fill: SAGE, style: 'plain' },
      { rect: rect(50, 517, 152, 75), fill: TAN, style: 'tile' },
    ],
    labelAt: { x: 126, y: 565 },
  },
  {
    id: 'arcade',
    label: 'Arcade',
    name: 'Arcade',
    tagline: 'Because not everything needs to be productive.',
    floors: [{ rect: rect(437, 517, 120, 100), fill: '#d3bccb', style: 'plain' }],
    labelAt: { x: 497, y: 605 },
  },
  {
    id: 'foyer',
    label: 'Foyer',
    name: 'Foyer',
    tagline: 'The front entrance of the house.',
    floors: [
      { rect: rect(280, 517, 157, 73), fill: SAGE, style: 'plain' },
      { rect: rect(280, 590, 157, 105), fill: BEIGE, style: 'plain' },
    ],
    labelAt: { x: 357, y: 580 },
  },
  {
    id: 'hall',
    label: 'Hallway',
    name: 'Hallway',
    tagline: 'Connects the workshop and the foyer.',
    floors: [{ rect: rect(202, 517, 78, 106), fill: BEIGE, style: 'plain' }],
    labelAt: { x: 241, y: 570 },
    showLabel: false,
  },
];

export const ROOM_BY_ID = Object.fromEntries(ROOMS.map((r) => [r.id, r])) as Record<RoomId, Room>;

/* ------------------------------------------------------------------ walls */

interface WallSpec {
  /** 'h' runs along x at height `at`; 'v' runs along y at x = `at`. */
  o: 'h' | 'v';
  at: number;
  from: number;
  to: number;
  gaps?: [number, number][];
}

const WALL_SPECS: WallSpec[] = [
  // horizontal
  { o: 'h', at: 35, from: 248, to: 498 },
  { o: 'h', at: 102, from: 45, to: 248 },
  { o: 'h', at: 93, from: 498, to: 702 },
  { o: 'h', at: 220, from: 248, to: 498, gaps: [[333, 408]] },
  { o: 'h', at: 288, from: 25, to: 248 },
  { o: 'h', at: 273, from: 498, to: 740 },
  { o: 'h', at: 415, from: 25, to: 202 },
  { o: 'h', at: 517, from: 25, to: 50 },
  { o: 'h', at: 517, from: 202, to: 740, gaps: [[330, 410]] },
  { o: 'h', at: 592, from: 50, to: 202 },
  { o: 'h', at: 623, from: 202, to: 280 },
  { o: 'h', at: 617, from: 437, to: 557 },
  { o: 'h', at: 695, from: 280, to: 437, gaps: [[330, 387]] },
  // vertical
  { o: 'v', at: 45, from: 102, to: 288 },
  { o: 'v', at: 248, from: 35, to: 288, gaps: [[228, 272]] },
  { o: 'v', at: 498, from: 35, to: 273, gaps: [[224, 273]] },
  { o: 'v', at: 702, from: 93, to: 273 },
  { o: 'v', at: 740, from: 273, to: 517 },
  { o: 'v', at: 557, from: 273, to: 617, gaps: [[360, 420]] },
  { o: 'v', at: 202, from: 288, to: 623, gaps: [[330, 372], [535, 575]] },
  { o: 'v', at: 25, from: 288, to: 517 },
  { o: 'v', at: 50, from: 517, to: 592 },
  { o: 'v', at: 280, from: 517, to: 695, gaps: [[545, 585]] },
  { o: 'v', at: 437, from: 517, to: 695, gaps: [[552, 596]] },
];

/** The front door is drawn as a doorway but you can't walk out of the house. */
const FRONT_DOOR: [number, number] = [330, 387];

const half = WALL / 2;

function segRect(o: 'h' | 'v', at: number, a: number, b: number): Rect {
  return o === 'h'
    ? rect(a - half, at - half, b - a + WALL, WALL)
    : rect(at - half, a - half, WALL, b - a + WALL);
}

function gapRect(o: 'h' | 'v', at: number, a: number, b: number): Rect {
  // The wall ends overlap half a thickness into the gap, so the opening is a bit narrower.
  return o === 'h'
    ? rect(a + half, at - half, b - a - WALL, WALL)
    : rect(at - half, a + half, WALL, b - a - WALL);
}

function buildWalls() {
  const walls: Rect[] = [];
  const doors: { rect: Rect; front: boolean }[] = [];
  for (const s of WALL_SPECS) {
    let cursor = s.from;
    for (const [g0, g1] of s.gaps ?? []) {
      if (g0 > cursor) walls.push(segRect(s.o, s.at, cursor, g0));
      doors.push({
        rect: gapRect(s.o, s.at, g0, g1),
        front: s.o === 'h' && s.at === 695 && g0 === FRONT_DOOR[0],
      });
      cursor = g1;
    }
    if (s.to > cursor) walls.push(segRect(s.o, s.at, cursor, s.to));
  }
  return { walls, doors };
}

export const { walls: WALLS, doors: DOORS } = buildWalls();

/** Invisible blockers: the front door step, so you stay inside. */
export const BLOCKERS: Rect[] = [rect(325, 692, 67, 20)];

/** Windows set into outside walls (drawn in the detailed view only). */
export const WINDOWS: Rect[] = [
  rect(290, 31, 44, 8),
  rect(410, 31, 44, 8),
  rect(560, 89, 60, 8),
  rect(41, 140, 8, 40),
  rect(698, 150, 8, 40),
  rect(736, 310, 8, 50),
  rect(736, 430, 8, 50),
  rect(21, 320, 8, 40),
  rect(21, 440, 8, 40),
  rect(610, 513, 64, 8),
  rect(470, 613, 50, 8),
];

/** Dashed "future" plots around the house, as on the plan. */
export const FUTURE_ZONES = [
  { d: 'M45 46 V20 H196', label: ['Future wing'], at: { x: 125, y: 42 } },
  { d: 'M566 46 H730 V60', label: ['Expansion'], at: { x: 647, y: 30 } },
  { d: 'M588 572 H722 V672 H588 Z', label: ['Future', 'extension'], at: { x: 655, y: 612 } },
] as const;

/* ------------------------------------------------------------------ props */

export type PropKind =
  | 'sofa'
  | 'rug'
  | 'coffeeTable'
  | 'tvConsole'
  | 'gameConsole'
  | 'wallFrame'
  | 'bulletinBoard'
  | 'plant'
  | 'bookshelf'
  | 'armchair'
  | 'writingDesk'
  | 'photoAlbum'
  | 'archiveCabinet'
  | 'mailbox'
  | 'desk'
  | 'computer'
  | 'planner'
  | 'officeChair'
  | 'calendar'
  | 'stickyNotes'
  | 'whiteboard'
  | 'counter'
  | 'cashRegister'
  | 'ledger'
  | 'safe'
  | 'piggyBank'
  | 'treadmill'
  | 'dumbbellRack'
  | 'trainingBoard'
  | 'bench'
  | 'clipboard'
  | 'medicineCabinet'
  | 'mirror'
  | 'notebook'
  | 'habitPlant'
  | 'workbench'
  | 'drawingTablet'
  | 'paintStation'
  | 'typewriter'
  | 'terminal'
  | 'arcadeCabinet'
  | 'arcadeCabinetSoon'
  | 'puzzleTable'
  | 'doormat';

export interface Prop {
  id: string;
  kind: PropKind;
  room: RoomId;
  rect: Rect;
  /** Blocks movement. `true` uses the whole rect; a Rect sets a custom footprint. */
  solid?: boolean | Rect;
  /** Interactive item id (see items.ts). */
  item?: string;
}

const potOf = (r: Rect): Rect => rect(r.x + r.w * 0.2, r.y + r.h * 0.5, r.w * 0.6, r.h * 0.5);

const plant = (id: string, room: RoomId, r: Rect): Prop => ({ id, kind: 'plant', room, rect: r, solid: potOf(r) });

export const PROPS: Prop[] = [
  // Lounge
  { id: 'rug', kind: 'rug', room: 'lounge', rect: rect(266, 318, 232, 150) },
  { id: 'sofa', kind: 'sofa', room: 'lounge', rect: rect(285, 252, 186, 46), solid: true },
  { id: 'coffee-table', kind: 'coffeeTable', room: 'lounge', rect: rect(318, 346, 122, 60), solid: true, item: 'coffee-table' },
  { id: 'tv', kind: 'tvConsole', room: 'lounge', rect: rect(330, 444, 108, 36), solid: true, item: 'tv' },
  { id: 'game-console', kind: 'gameConsole', room: 'lounge', rect: rect(446, 452, 36, 26), solid: true, item: 'game-console' },
  { id: 'wall-frame', kind: 'wallFrame', room: 'lounge', rect: rect(207, 388, 10, 40), solid: true, item: 'wall-frame' },
  { id: 'bulletin-board', kind: 'bulletinBoard', room: 'lounge', rect: rect(542, 290, 10, 50), solid: true, item: 'bulletin-board' },
  plant('lounge-plant-l', 'lounge', rect(212, 462, 30, 40)),
  plant('lounge-plant-r', 'lounge', rect(518, 468, 28, 38)),

  // Office
  { id: 'office-desk', kind: 'desk', room: 'office', rect: rect(62, 114, 158, 48), solid: true },
  { id: 'computer', kind: 'computer', room: 'office', rect: rect(76, 118, 56, 34), item: 'computer' },
  { id: 'planner', kind: 'planner', room: 'office', rect: rect(152, 122, 46, 28), item: 'planner' },
  { id: 'office-chair', kind: 'officeChair', room: 'office', rect: rect(106, 172, 46, 36) },
  { id: 'calendar', kind: 'calendar', room: 'office', rect: rect(224, 109, 17, 22), solid: true, item: 'calendar' },
  { id: 'whiteboard', kind: 'whiteboard', room: 'office', rect: rect(50, 170, 10, 58), solid: true, item: 'whiteboard' },
  { id: 'sticky-notes', kind: 'stickyNotes', room: 'office', rect: rect(184, 182, 34, 28), solid: true, item: 'sticky-notes' },
  plant('office-plant', 'office', rect(52, 238, 28, 38)),

  // Memory Library
  { id: 'bookshelf', kind: 'bookshelf', room: 'library', rect: rect(268, 44, 212, 40), solid: true, item: 'bookshelf' },
  { id: 'armchair', kind: 'armchair', room: 'library', rect: rect(264, 106, 54, 56), solid: true },
  { id: 'writing-desk', kind: 'writingDesk', room: 'library', rect: rect(336, 106, 56, 56), solid: true, item: 'writing-desk' },
  { id: 'photo-album', kind: 'photoAlbum', room: 'library', rect: rect(408, 116, 36, 30), solid: true, item: 'photo-album' },
  { id: 'archive-cabinet', kind: 'archiveCabinet', room: 'library', rect: rect(452, 96, 36, 54), solid: true, item: 'archive-cabinet' },
  { id: 'mailbox', kind: 'mailbox', room: 'library', rect: rect(262, 174, 24, 32), solid: true, item: 'mailbox' },
  plant('library-plant', 'library', rect(458, 164, 30, 40)),

  // Treasury
  { id: 'treasury-counter', kind: 'counter', room: 'treasury', rect: rect(520, 108, 160, 46), solid: true },
  { id: 'cash-register', kind: 'cashRegister', room: 'treasury', rect: rect(528, 111, 44, 34), item: 'cash-register' },
  { id: 'ledger', kind: 'ledger', room: 'treasury', rect: rect(596, 116, 44, 28), item: 'ledger' },
  { id: 'safe', kind: 'safe', room: 'treasury', rect: rect(620, 180, 54, 54), solid: true, item: 'safe' },
  { id: 'piggy-bank', kind: 'piggyBank', room: 'treasury', rect: rect(528, 184, 42, 32), solid: true, item: 'piggy-bank' },
  plant('treasury-plant', 'treasury', rect(666, 226, 28, 38)),

  // Gym
  { id: 'treadmill', kind: 'treadmill', room: 'gym', rect: rect(574, 286, 52, 104), solid: true, item: 'treadmill' },
  { id: 'dumbbell-rack', kind: 'dumbbellRack', room: 'gym', rect: rect(646, 286, 64, 32), solid: true, item: 'dumbbell-rack' },
  { id: 'training-board', kind: 'trainingBoard', room: 'gym', rect: rect(723, 336, 10, 64), solid: true, item: 'training-board' },
  { id: 'bench', kind: 'bench', room: 'gym', rect: rect(650, 372, 52, 88), solid: true },
  { id: 'clipboard', kind: 'clipboard', room: 'gym', rect: rect(584, 428, 26, 32), solid: true, item: 'clipboard' },

  // Wellness
  { id: 'medicine-cabinet', kind: 'medicineCabinet', room: 'wellness', rect: rect(36, 298, 54, 70), solid: true, item: 'medicine-cabinet' },
  { id: 'mirror', kind: 'mirror', room: 'wellness', rect: rect(104, 298, 56, 44), solid: true, item: 'mirror' },
  { id: 'notebook', kind: 'notebook', room: 'wellness', rect: rect(168, 300, 26, 26), solid: true, item: 'notebook' },
  { id: 'habit-plant', kind: 'habitPlant', room: 'wellness', rect: rect(36, 372, 28, 36), solid: true, item: 'habit-plant' },

  // Workshop
  { id: 'workbench', kind: 'workbench', room: 'workshop', rect: rect(38, 426, 112, 42), solid: true },
  { id: 'drawing-tablet', kind: 'drawingTablet', room: 'workshop', rect: rect(54, 431, 42, 30), item: 'drawing-tablet' },
  { id: 'paint-station', kind: 'paintStation', room: 'workshop', rect: rect(160, 425, 32, 46), solid: true, item: 'paint-station' },
  { id: 'typewriter', kind: 'typewriter', room: 'workshop', rect: rect(62, 524, 44, 30), solid: true, item: 'typewriter' },
  { id: 'terminal', kind: 'terminal', room: 'workshop', rect: rect(118, 524, 46, 30), solid: true, item: 'terminal' },

  // Arcade
  { id: 'arcade-cabinet', kind: 'arcadeCabinet', room: 'arcade', rect: rect(448, 526, 40, 40), solid: true, item: 'arcade-cabinet' },
  { id: 'more-machines', kind: 'arcadeCabinetSoon', room: 'arcade', rect: rect(502, 526, 40, 40), solid: true, item: 'more-machines' },
  { id: 'puzzle-table', kind: 'puzzleTable', room: 'arcade', rect: rect(500, 570, 44, 30), solid: true, item: 'puzzle-table' },

  // Foyer and hallway
  { id: 'doormat', kind: 'doormat', room: 'foyer', rect: rect(322, 616, 74, 44) },
  plant('foyer-plant', 'foyer', rect(398, 640, 26, 36)),
  plant('hall-plant', 'hall', rect(244, 584, 26, 32)),
];

/** Where the character appears: the Lounge, next to the Gym door. */
export const SPAWN = { x: 512, y: 420 } as const;

/* --------------------------------------------------------------- helpers */

export const SOLIDS: Rect[] = [
  ...WALLS,
  ...BLOCKERS,
  ...PROPS.flatMap((p) => (p.solid === true ? [p.rect] : p.solid ? [p.solid] : [])),
];

const inside = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** Which room a point is in, or null if it is outside every floor. */
export function roomAt(x: number, y: number): RoomId | null {
  for (const room of ROOMS) {
    if (room.floors.some((f) => inside(f.rect, x, y))) return room.id;
  }
  return null;
}
