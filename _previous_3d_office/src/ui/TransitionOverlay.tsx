import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getRoom } from '@/services/navigation';
import { useStore } from '@/state/store';
import { doorScreen, motion as motionPrefs } from '@/state/actions';
import { RoomIcon } from './icons';
import { textOn } from '@/theme/theme';

function lighten(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * amt);
  return `rgb(${ch(16)} ${ch(8)} ${ch(0)})`;
}

/**
 * The colour wipe into the destination: an arch (the doorway shape) grows out
 * of the door the character walked through, a soft wash fills the screen, and
 * the room name settles in the middle. Reduced motion: a short fade.
 */
export function TransitionOverlay() {
  const phase = useStore((s) => s.phase);
  const room = getRoom(useStore((s) => s.selectedId));
  const show = phase === 'transition' && !!room;
  const reduced = motionPrefs.reduced;

  const origin = useMemo(() => ({ x: doorScreen.x * 100, y: doorScreen.y * 100 }), [show]);

  return (
    <AnimatePresence>
      {show && room && (
        <motion.div key="transition" className="fixed inset-0 z-[60] overflow-hidden" initial={{ opacity: 1 }} exit={{ opacity: 0 }} aria-live="assertive">
          <motion.div
            className="absolute inset-0"
            style={{ background: room.accentColor, color: textOn(room.accentColor) }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? 0.3 : 0.55, delay: reduced ? 0 : 0.35, ease: 'easeInOut' }}
          />
          {!reduced &&
            [0, 1].map((i) => (
              <motion.div
                key={i}
                className="absolute"
                style={{
                  left: `${origin.x}%`,
                  top: `${origin.y}%`,
                  width: '260vmax',
                  height: '300vmax',
                  marginLeft: '-130vmax',
                  marginTop: '-130vmax',
                  borderRadius: '130vmax 130vmax 0 0',
                  background: i === 0 ? lighten(room.accentColor, 0.45) : room.accentColor,
                  transformOrigin: '50% 43%',
                }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.85, delay: i * 0.12, ease: [0.7, 0, 0.25, 1] }}
              />
            ))}
          <motion.div
            className="absolute inset-0 grid place-items-center"
            style={{ color: textOn(room.accentColor) }}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: reduced ? 0.1 : 0.55 }}
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="grid size-16 place-items-center rounded-3xl bg-current/15">
                <RoomIcon type={room.roomType} className="size-8" />
              </span>
              <p className="font-display text-3xl font-semibold drop-shadow-sm sm:text-4xl">{room.name}</p>
              <p className="text-sm font-bold opacity-90">Opening {room.displayTarget}…</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
