import { useEffect, useMemo } from 'react';
import { Heart, Sparkles, PartyPopper } from 'lucide-react';
import type { Match } from '../types';
import { KIND_LABEL } from '../data/catalog';

interface Props {
  match: Match;
  onClose: () => void;
}

/** Взрыв конфетти без библиотек — на canvas. */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 80 }, () => ({
        x: Math.random() * 100,
        delay: Math.random() * 0.5,
        dur: 1.6 + Math.random() * 1.4,
        size: 6 + Math.random() * 8,
        rot: Math.random() * 360,
        color: ['#f472b6', '#a855f7', '#38bdf8', '#fbbf24', '#f87171', '#34d399'][
          Math.floor(Math.random() * 6)
        ],
      })),
    [],
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            left: `${p.x}%`,
            width: p.size,
            height: p.size * 0.6,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            transform: `rotate(${p.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}

export function MatchOverlay({ match, onClose }: Props) {
  useEffect(() => {
    if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 120]);
    const t = window.setTimeout(onClose, 8000);
    return () => window.clearTimeout(t);
  }, [onClose]);

  return (
    <div className="match" role="dialog" aria-label="Находка">
      <Confetti />
      <div className="match__glow" aria-hidden="true" />
      <div className="match__content">
        <div className="match__badge">
          <PartyPopper size={16} /> Совпадение!
        </div>
        <div className="match__ring">
          <div className="match__ring-poster" style={{ backgroundImage: `url(${match.poster})` }} />
          <span className="match__heart">
            <Heart size={26} fill="currentColor" />
          </span>
        </div>
        <h2 className="match__title">
          <Sparkles size={22} /> Находка!
        </h2>
        <p className="match__text">
          Вы оба выбрали <b>«{match.title}»</b>
          <br />
          <span className="match__kind">{KIND_LABEL[match.kind]}</span>
        </p>
        <button className="match__btn" onClick={onClose}>
          <Heart size={18} fill="currentColor" /> Класс, идём дальше
        </button>
      </div>
    </div>
  );
}