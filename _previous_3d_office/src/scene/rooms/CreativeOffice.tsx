import { PALETTE } from '../materials';
import { Desk, Keyboard, Mug, OfficeChair, Rug } from '../props/Furniture';
import { CubbyShelf, Laptop, LowCabinet, ShelfTop, TableLamp } from '../props/Office';
import { Plant } from '../props/Plants';
import type { InteriorProps } from './types';

/**
 * Room 01: a bright creative office in the style of the reference: a birch
 * work table with teal task chairs on a bordered rug, cube shelving and low
 * cabinets under tall windows, and palms in the corners.
 */
export function CreativeOffice({ w, d, accent, closed: C, compact }: InteriorProps) {
  const O = -C;
  const far = -d / 2 + 0.13;
  const side = w / 2 - 0.13;
  const tx = O * (compact ? 0.2 : 0.35);
  const tz = -0.85;
  const winX = w * 0.23; // far-wall windows sit at 27% / 73% of the wall
  return (
    <group>
      <Rug position={[tx, 0, tz]} w={compact ? 3.2 : 4.4} d={3.2} pattern="border" colors={[PALETTE.rugBeige, PALETTE.rugBorder, PALETTE.rugLine]} />

      {/* the work table */}
      <Desk position={[tx, 0, tz]} w={compact ? 1.5 : 2.0} d={1.05} />
      <Laptop position={[tx + 0.25, 0.76, tz - 0.12]} rotation={0.15} accent={accent} />
      <Keyboard position={[tx - 0.35, 0.765, tz + 0.15]} rotation={-0.1} />
      <Plant kind="bush" position={[tx - 0.15, 0.76, tz - 0.3]} scale={0.3} potColor={PALETTE.trim} potShape="round" seed={4} />
      <Plant kind="fern" position={[tx + 0.7, 0.76, tz + 0.28]} scale={0.28} potColor={PALETTE.terracotta} potShape="round" seed={5} />
      <Mug position={[tx - 0.75, 0.76, tz - 0.2]} color={accent} />
      <OfficeChair position={[tx - 0.45, 0, tz - 0.85]} rotation={0.15} />
      <OfficeChair position={[tx + 0.5, 0, tz - 0.85]} rotation={-0.1} />
      <OfficeChair position={[tx + 0.35, 0, tz + 0.85]} rotation={Math.PI - 0.2} />
      {!compact && <OfficeChair position={[tx - 1.4, 0, tz + 0.05]} rotation={Math.PI / 2 + 0.2} />}

      {/* far wall: cube shelving between the windows, low cabinets beneath them */}
      <CubbyShelf position={[0, 0, far + 0.2]} cols={3} rows={5} seed={11} accent={accent} />
      <ShelfTop position={[0, 2.2, far + 0.2]} w={1.2} seed={2} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <LowCabinet position={[s * winX, 0, far + 0.24]} w={2.1} seed={20 + s} />
          <ShelfTop position={[s * winX, 0.6, far + 0.24]} w={2.0} seed={s > 0 ? 3 : 5} />
        </group>
      ))}

      {/* solid side wall: shelves either side of the window, a cabinet under it */}
      <CubbyShelf position={[C * (side - 0.2), 0, -(d / 2 - 1.0)]} rotation={-C * (Math.PI / 2)} cols={4} rows={4} seed={12} accent={accent} />
      <TableLamp position={[C * (side - 0.2), 1.79, -(d / 2 - 0.55)]} />
      <Plant kind="topiary" position={[C * (side - 0.2), 1.79, -(d / 2 - 1.5)]} scale={0.5} potColor={PALETTE.trim} seed={6} />
      <LowCabinet position={[C * (side - 0.24), 0, 0]} rotation={-C * (Math.PI / 2)} w={2.4} seed={9} />
      <ShelfTop position={[C * (side - 0.24), 0.6, 0]} rotation={-C * (Math.PI / 2)} w={2.2} seed={7} />
      {!compact && <CubbyShelf position={[C * (side - 0.2), 0, d / 2 - 0.95]} rotation={-C * (Math.PI / 2)} cols={3} rows={3} seed={13} accent={accent} />}

      {/* palms */}
      <Plant kind="palm" position={[O * (side - 0.55), 0, far + 0.6]} scale={1.35} potColor={PALETTE.pot} seed={14} />
      <Plant kind="palm" position={[C * (side - 0.6), 0, 1.9]} scale={1.15} potColor={PALETTE.pot} seed={15} />

    </group>
  );
}
