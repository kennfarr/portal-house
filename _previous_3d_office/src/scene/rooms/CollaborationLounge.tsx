import { PALETTE } from '../materials';
import { Desk, Mug, OfficeChair, Rug, Sofa, Table, Whiteboard } from '../props/Furniture';
import { CubbyShelf, Laptop, LowCabinet, ShelfTop, TableLamp } from '../props/Office';
import { Plant } from '../props/Plants';
import { whiteboardTexture } from '../textures';
import type { InteriorProps } from './types';

/** Room 03: a cosy collaboration lounge: a long birch meeting table with teal chairs, a whiteboard, a sofa by the window. */
export function CollaborationLounge({ w, d, accent, closed: C, compact }: InteriorProps) {
  const O = -C;
  const far = -d / 2 + 0.13;
  const side = w / 2 - 0.13;
  const board = whiteboardTexture(accent);
  const tx = O * 0.4;
  const tz = -0.85;
  const winX = w * 0.23; // far-wall windows sit at 27% / 73% of the wall
  const chairs: [number, number, number][] = compact
    ? [
        [tx - 1.2, tz, Math.PI / 2],
        [tx + 1.2, tz, -Math.PI / 2],
      ]
    : [
        [tx - 1.55, tz, Math.PI / 2],
        [tx + 1.55, tz, -Math.PI / 2],
        [tx - 0.55, tz - 0.85, 0],
        [tx + 0.55, tz - 0.85, 0],
        [tx - 0.55, tz + 0.85, Math.PI],
        [tx + 0.55, tz + 0.85, Math.PI],
      ];
  return (
    <group>
      <Rug position={[tx, 0, tz]} w={compact ? 3 : 4.4} d={3.0} pattern="border" colors={[PALETTE.rugBeige, PALETTE.rugBorder, PALETTE.rugLine]} />
      <Desk position={[tx, 0, tz]} w={compact ? 1.7 : 2.4} d={1.05} />
      {chairs.map(([x, z, r], i) => (
        <OfficeChair key={i} position={[x, 0, z]} rotation={r} color={i % 3 === 2 ? PALETTE.seatDark : PALETTE.seat} />
      ))}
      <Laptop position={[tx - 0.45, 0.76, tz - 0.15]} rotation={0.1} accent={accent} />
      <Laptop position={[tx + 0.5, 0.76, tz + 0.18]} rotation={Math.PI - 0.15} accent={accent} />
      <Mug position={[tx + 0.1, 0.76, tz - 0.25]} color={accent} />
      <Plant kind="bush" position={[tx + 0.05, 0.76, tz + 0.1]} scale={0.3} potColor={PALETTE.trim} potShape="round" seed={34} />

      {/* far wall: the whiteboard between the windows, cabinets beneath them */}
      <Whiteboard position={[0, 0, far + 0.45]} map={board} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <LowCabinet position={[s * winX, 0, far + 0.24]} w={2.1} seed={60 + s} />
          <ShelfTop position={[s * winX, 0.6, far + 0.24]} w={2.0} seed={s > 0 ? 8 : 9} />
        </group>
      ))}

      {/* solid side wall: shelves, and a sofa under the window */}
      <CubbyShelf position={[C * (side - 0.2), 0, -(d / 2 - 1.0)]} rotation={-C * (Math.PI / 2)} cols={4} rows={4} seed={70} accent={accent} />
      <TableLamp position={[C * (side - 0.2), 1.79, -(d / 2 - 0.55)]} />
      <Plant kind="topiary" position={[C * (side - 0.2), 1.79, -(d / 2 - 1.5)]} scale={0.5} potColor={PALETTE.trim} seed={71} />
      <Sofa position={[C * (side - 0.5), 0, 0.2]} rotation={-C * (Math.PI / 2)} w={2.2} color={PALETTE.sage} pillow={accent} />
      <Table position={[C * (side - 1.55), 0, 0.2]} rx={0.36} rz={0.36} h={0.4} />
      <Mug position={[C * (side - 1.5), 0.4, 0.1]} color={accent} />
      {!compact && <CubbyShelf position={[C * (side - 0.2), 0, d / 2 - 0.95]} rotation={-C * (Math.PI / 2)} cols={3} rows={3} seed={72} accent={accent} />}

      <Plant kind="palm" position={[O * (side - 0.55), 0, far + 0.6]} scale={1.35} potColor={PALETTE.pot} seed={31} />
      <Plant kind="palm" position={[C * (side - 0.6), 0, 1.9]} scale={1.1} potColor={PALETTE.pot} seed={32} />
    </group>
  );
}
