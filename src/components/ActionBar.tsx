import { Heart, X, Undo2, Star } from 'lucide-react';
import type { Card } from '../types';

interface Props {
  card: Card | undefined;
  onLike: () => void;
  onNope: () => void;
  onInfo: () => void;
}

export function ActionBar({ card, onLike, onNope, onInfo }: Props) {
  return (
    <div className="actions">
      <button className="act act--nope" onClick={onNope} aria-label="Не нравится">
        <X size={26} />
      </button>
      <button className="act act--info" onClick={onInfo} aria-label="Подробнее" disabled={!card}>
        <Star size={18} />
      </button>
      <button className="act act--like" onClick={onLike} aria-label="Нравится">
        <Heart size={28} fill="currentColor" />
      </button>
    </div>
  );
}

export { Undo2 };