import { useEffect, useMemo } from 'react';
import { Heart, Sparkles } from 'lucide-react';

/** Оверлей «вы нашлись» — срабатывает при первом соединении с партнёром. */
export function ConnectionOverlay({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onClose, 4200);
    return () => window.clearTimeout(t);
  }, [onClose]);

  const hearts = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        left: (i * 6.3 + 4) % 100,
        delay: (i % 8) * 0.18,
        dur: 2.6 + (i % 5) * 0.5,
        size: 14 + (i % 4) * 7,
      })),
    [],
  );

  return (
    <div className="found" role="dialog" aria-label="Вы нашлись" onClick={onClose}>
      <div className="found__hearts" aria-hidden="true">
        {hearts.map((h, i) => (
          <span
            key={i}
            className="found__heart"
            style={{
              left: `${h.left}%`,
              animationDelay: `${h.delay}s`,
              animationDuration: `${h.dur}s`,
            }}
          >
            <Heart size={h.size} fill="currentColor" />
          </span>
        ))}
      </div>
      <div className="found__content">
        <div className="found__ring">
          <Heart size={46} fill="currentColor" />
        </div>
        <h2 className="found__title">
          <Sparkles size={22} /> Вы нашлись!
        </h2>
        <p className="found__text">Теперь вы всегда на одной волне</p>
      </div>
    </div>
  );
}