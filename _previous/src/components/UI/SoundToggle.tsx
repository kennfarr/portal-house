import { useExperienceStore } from '@/state/useExperienceStore';
import { setSoundEnabled } from '@/services/audio';

/** Sound is off by default; the AudioContext is created only on this click. */
export function SoundToggle() {
  const soundOn = useExperienceStore((s) => s.soundOn);
  const setSoundOn = useExperienceStore((s) => s.setSoundOn);

  const toggle = () => {
    const next = !soundOn;
    setSoundOn(next);
    void setSoundEnabled(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={soundOn}
      aria-label={soundOn ? 'Mute sound' : 'Enable sound'}
      className="glass flex h-10 w-10 items-center justify-center rounded-full text-bone transition hover:border-gold/40"
    >
      <span className="flex h-3.5 items-end gap-[3px]" aria-hidden="true">
        {[0.45, 1, 0.7, 0.9].map((h, i) => (
          <span
            key={i}
            className="block w-[2px] rounded-full bg-current transition-all duration-500"
            style={{
              height: soundOn ? `${h * 100}%` : '18%',
              opacity: soundOn ? 1 : 0.55,
              animation: soundOn ? `eq 1.${i + 1}s ease-in-out ${i * 0.12}s infinite alternate` : 'none',
            }}
          />
        ))}
      </span>
      <style>{`@keyframes eq { from { transform: scaleY(0.45) } to { transform: scaleY(1) } } [aria-pressed] span span { transform-origin: bottom; }`}</style>
    </button>
  );
}
