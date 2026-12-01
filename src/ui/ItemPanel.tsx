import { useEffect, useRef, useState } from 'react';
import { QUOTES, type Item } from '@/game/items';
import { ROOM_BY_ID } from '@/game/world';
import { CloseIcon } from './icons';

function randomQuote(not?: string) {
  const pool = QUOTES.filter((q) => q !== not);
  return pool[Math.floor(Math.random() * pool.length)] ?? QUOTES[0]!;
}

/**
 * What opens when you use an object. Everything stays inside the game:
 * no links, no navigation. Features marked "soon" show a placeholder.
 */
export function ItemPanel({ item, onClose }: { item: Item; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [quote, setQuote] = useState(() => randomQuote());

  useEffect(() => {
    closeRef.current?.focus();
  }, [item.id]);

  const room = ROOM_BY_ID[item.room];

  return (
    <div className="panel-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="panel" role="dialog" aria-modal="true" aria-labelledby="panel-title">
        <header className="panel-head">
          <span className="panel-chip">
            {room.name} · {item.object}
          </span>
          <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label="Close (Esc)" title="Close (Esc)">
            <CloseIcon />
          </button>
        </header>
        <h2 id="panel-title" className="panel-title">
          {item.feature}
        </h2>
        <p className="panel-desc">{item.description}</p>

        {item.id === 'wall-frame' ? (
          <figure className="quote">
            <blockquote>{quote}</blockquote>
            <button type="button" className="btn" onClick={() => setQuote((q) => randomQuote(q))}>
              Another quote
            </button>
          </figure>
        ) : (
          <div className="soon">
            <span className="soon-badge">Coming soon</span>
            <span>This room feature is not connected yet, so nothing opens outside the house.</span>
          </div>
        )}
      </section>
    </div>
  );
}
