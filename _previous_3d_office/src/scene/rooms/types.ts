/**
 * Room interiors are laid out in room-local coordinates:
 *  - x ∈ [-w/2, w/2] along the door wall, z ∈ [-d/2, d/2]
 *  - the door is at (0, d/2); the lobby is toward +z
 *  - keep |x| < 0.9 clear for z > d/2 - 3 (the character's walking lane)
 */
export interface InteriorProps {
  w: number;
  d: number;
  accent: string;
  /** +1 / -1: the room-local X side that is a solid wall (place tall furniture there). */
  closed: 1 | -1;
  /** True when the other X side is open to the camera. */
  hasOpenSide: boolean;
  /** Narrow rooms (several back rooms) drop some furniture. */
  compact: boolean;
}
