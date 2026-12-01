import type { ThreeEvent } from '@react-three/fiber';
import { useStore } from '@/state/store';
import { sfx } from '@/services/audio';
import { selectRoom } from './director';

/**
 * Pointer handlers shared by a room's doorway and its floor.
 * Mouse: hover previews, click enters. Touch/pen: first tap previews, second tap enters.
 */
export function roomHandlers(id: string, index: number, disabled: boolean) {
  return {
    onPointerOver(e: ThreeEvent<PointerEvent>) {
      e.stopPropagation();
      const st = useStore.getState();
      if (e.pointerType !== 'mouse' || (st.phase !== 'explore' && st.phase !== 'intro')) return;
      document.body.style.cursor = disabled ? 'not-allowed' : 'pointer';
      if (st.hoveredId !== id) {
        st.setHovered(id);
        sfx.hover(index);
      }
    },
    onPointerOut(e: ThreeEvent<PointerEvent>) {
      if (e.pointerType !== 'mouse') return;
      document.body.style.cursor = '';
      const st = useStore.getState();
      if (st.hoveredId === id && st.phase === 'explore') st.setHovered(null);
    },
    onClick(e: ThreeEvent<MouseEvent>) {
      e.stopPropagation();
      const st = useStore.getState();
      if (st.phase !== 'explore' && st.phase !== 'intro') return;
      const pointerType = (e.nativeEvent as PointerEvent).pointerType;
      if (pointerType && pointerType !== 'mouse' && st.hoveredId !== id) {
        st.setHovered(id);
        sfx.hover(index);
        return;
      }
      document.body.style.cursor = '';
      selectRoom(id);
    },
  };
}
