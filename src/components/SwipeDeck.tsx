import { useCallback, useRef, useState } from 'react';
import { Heart, X, Star, Clock, ChefHat, Tv, Film, Info, RotateCcw } from 'lucide-react';
import type { Card } from '../types';
import { KIND_LABEL } from '../data/catalog';

interface Props {
  cards: Card[];
  onSwipe: (id: string, like: boolean) => void;
  onOpen: (card: Card) => void;
}

const THRESHOLD = 110;
const TAP_SLOP = 9;

const KIND_ICON = {
  movie: Film,
  series: Tv,
  food: ChefHat,
} as const;

export function SwipeDeck({ cards, onSwipe, onOpen }: Props) {
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false, flying: false });
  const start = useRef<{ x: number; y: number } | null>(null);
  const delta = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const top = cards[0];

  // При смене верхней карточки сбрасываем «улёт» прошлой синхронно,
  // иначе новая карточка успевает отрисоваться сдвинутой и невидимой (баг после свайпа)
  const [prevTopId, setPrevTopId] = useState(top?.id);
  if (top?.id !== prevTopId) {
    setPrevTopId(top?.id);
    setDrag({ x: 0, y: 0, active: false, flying: false });
  }

  const finish = useCallback(
    (like: boolean) => {
      if (!top) return;
      const id = top.id;
      // Анимация улёта карточки за край экрана
      setDrag({ x: like ? 520 : -520, y: 0, active: false, flying: true });
      window.setTimeout(() => onSwipe(id, like), 230);
    },
    [top, onSwipe],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    if (drag.flying) return;
    start.current = { x: e.clientX, y: e.clientY };
    delta.current = { x: 0, y: 0 };
    setDrag({ x: 0, y: 0, active: true, flying: false });
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    delta.current = { x: dx, y: dy };
    setDrag({ x: dx, y: dy, active: true, flying: false });
  };

  const onPointerUp = () => {
    if (!start.current) return;
    start.current = null;
    const { x, y } = delta.current;

    // Короткий тап без движения — открываем подробную карточку
    if (Math.abs(x) < TAP_SLOP && Math.abs(y) < TAP_SLOP) {
      setDrag({ x: 0, y: 0, active: false, flying: false });
      if (top) onOpen(top);
      return;
    }

    if (x > THRESHOLD) finish(true);
    else if (x < -THRESHOLD) finish(false);
    else setDrag({ x: 0, y: 0, active: false, flying: false });
  };

  if (!top) {
    return (
      <div className="deck deck--empty">
        <div className="deck__empty-card">
          <RotateCcw size={30} />
          <b>Колода пуста</b>
          <p>Смените категорию или сбросьте сессию — карточки вернутся.</p>
        </div>
      </div>
    );
  }

  const rot = drag.x / 18;
  const likeOpacity = Math.min(1, Math.max(0, drag.x / THRESHOLD));
  const nopeOpacity = Math.min(1, Math.max(0, -drag.x / THRESHOLD));
  const Icon = KIND_ICON[top.kind];

  return (
    <div className="deck">
      {/* Стек: следующие две карточки */}
      {cards.slice(1, 3).map((c, i) => (
        <div
          key={c.id}
          className="deck__ghost"
          style={{
            ['--i' as string]: String(i + 1),
          }}
        >
          <div className="deck__ghost-poster" style={{ backgroundImage: `url(${c.poster})` }} />
        </div>
      ))}

      <div
        key={top.id}
        ref={cardRef}
        className={`swipe-card ${drag.active ? 'is-dragging' : ''} ${drag.flying ? 'is-flying' : ''}`}
        style={{
          transform: `translate(${drag.x}px, ${drag.y * 0.35}px) rotate(${rot}deg)`,
          transition: drag.active
            ? 'none'
            : drag.flying
              ? 'transform .24s cubic-bezier(.4,0,.9,.4), opacity .24s ease'
              : 'transform .42s cubic-bezier(.22,1,.36,1)',
          opacity: drag.flying ? 0 : 1,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="swipe-card__poster"
          style={{ backgroundImage: `url(${top.poster})` }}
          aria-hidden="true"
        />
        <div className="swipe-card__scrim" aria-hidden="true" />

        {/* Маркеры решения */}
        <div className="swipe-card__stamp swipe-card__stamp--like" style={{ opacity: likeOpacity }}>
          <Heart size={30} fill="currentColor" />
          <span>Находка</span>
        </div>
        <div className="swipe-card__stamp swipe-card__stamp--nope" style={{ opacity: nopeOpacity }}>
          <X size={30} />
          <span>Пропустить</span>
        </div>

        <div className="swipe-card__body">
          <div className="swipe-card__more" aria-hidden="true">
            <Info size={12} /> Нажмите, чтобы открыть подробности
          </div>
          <div className="swipe-card__top">
            <span className="chip chip--kind">
              <Icon size={13} />
              {KIND_LABEL[top.kind]}
            </span>
            {top.rating != null && (
              <span className="chip chip--rating">
                <Star size={12} fill="currentColor" />
                {top.rating.toFixed(1)}
              </span>
            )}
            {top.runtime && (
              <span className="chip chip--meta">
                <Clock size={12} />
                {top.runtime}
              </span>
            )}
          </div>

          <h2 className="swipe-card__title">{top.title}</h2>
          <div className="swipe-card__sub">
            {top.year && <span>{top.year}</span>}
            {top.director && <span>{top.director}</span>}
            {top.cuisine && <span>{top.cuisine}</span>}
            {top.category && !top.cuisine && <span>{top.category}</span>}
          </div>

          <div className="swipe-card__genres">
            {top.genres.slice(0, 4).map((g) => (
              <span key={g} className="pill">
                {g}
              </span>
            ))}
          </div>

          <p className="swipe-card__plot">{top.plot}</p>

          {top.kind === 'food' && top.ingredients && (
            <div className="swipe-card__ingredients">
              <div className="swipe-card__ingredients-head">
                <Info size={13} />
                Состав · {top.ingredients.length} ингр.
              </div>
              <div className="swipe-card__ingredients-list">
                {top.ingredients.slice(0, 8).map((ing, i) => (
                  <span key={`${ing.name}-${i}`} className="ing">
                    {ing.name}
                  </span>
                ))}
                {top.ingredients.length > 8 && (
                  <span className="ing ing--more">+{top.ingredients.length - 8}</span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="deck__hint">
        <span className="deck__hint-left">← не нравится</span>
        <span className="deck__hint-right">нравится →</span>
      </div>
    </div>
  );
}