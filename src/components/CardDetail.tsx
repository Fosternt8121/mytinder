import { useEffect } from 'react';
import {
  X,
  Heart,
  Star,
  Clock,
  ChefHat,
  Tv,
  Film,
  Users,
  Clapperboard,
  UtensilsCrossed,
  Globe2,
  Sparkles,
} from 'lucide-react';
import type { Card } from '../types';
import { KIND_LABEL } from '../data/catalog';

interface Props {
  card: Card;
  onClose: () => void;
  onLike: () => void;
  onNope: () => void;
}

const KIND_ICON = {
  movie: Film,
  series: Tv,
  food: ChefHat,
} as const;

export function CardDetail({ card, onClose, onLike, onNope }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onLike();
      if (e.key === 'ArrowLeft') onNope();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, onLike, onNope]);

  const Icon = KIND_ICON[card.kind];
  const isFood = card.kind === 'food';

  return (
    <div className="detail" role="dialog" aria-label={card.title} onClick={onClose}>
      <div className="detail__sheet" onClick={(e) => e.stopPropagation()}>
        <div className="detail__hero">
          <div
            className="detail__poster"
            style={{ backgroundImage: `url(${card.poster})` }}
            aria-hidden="true"
          />
          <div className="detail__hero-scrim" aria-hidden="true" />

          <button className="detail__close" onClick={onClose} aria-label="Закрыть">
            <X size={20} />
          </button>

          <div className="detail__hero-body">
            <div className="detail__chips">
              <span className="chip chip--kind">
                <Icon size={13} />
                {KIND_LABEL[card.kind]}
              </span>
              {card.rating != null && (
                <span className="chip chip--rating">
                  <Star size={12} fill="currentColor" />
                  {card.rating.toFixed(1)}
                </span>
              )}
              {card.runtime && (
                <span className="chip chip--meta">
                  <Clock size={12} />
                  {card.runtime}
                </span>
              )}
            </div>

            <h2 className="detail__title">{card.title}</h2>

            <div className="detail__sub">
              {card.year && <span>{card.year}</span>}
              {card.director && <span>{card.director}</span>}
              {card.cuisine && <span>{card.cuisine}</span>}
              {card.category && <span>{card.category}</span>}
            </div>
          </div>
        </div>

        <div className="detail__content">
          <div className="detail__genres">
            {card.genres.map((g) => (
              <span key={g} className="pill pill--dark">
                {g}
              </span>
            ))}
          </div>

          <section className="detail__section">
            <h3 className="detail__section-title">
              <Sparkles size={15} />
              {isFood ? 'О блюде' : 'Описание'}
            </h3>
            <p className="detail__plot">{card.plot}</p>
          </section>

          {!isFood && (card.director || card.actors) && (
            <section className="detail__section">
              <h3 className="detail__section-title">
                <Clapperboard size={15} />
                Съёмочная группа
              </h3>
              <div className="detail__facts">
                {card.director && (
                  <div className="fact">
                    <span className="fact__icon">
                      <Clapperboard size={15} />
                    </span>
                    <div>
                      <span className="fact__label">Режиссёр</span>
                      <b className="fact__value">{card.director}</b>
                    </div>
                  </div>
                )}
                {card.actors && (
                  <div className="fact">
                    <span className="fact__icon">
                      <Users size={15} />
                    </span>
                    <div>
                      <span className="fact__label">В ролях</span>
                      <b className="fact__value">{card.actors}</b>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {isFood && card.ingredients && card.ingredients.length > 0 && (
            <section className="detail__section">
              <h3 className="detail__section-title">
                <UtensilsCrossed size={15} />
                Состав · {card.ingredients.length}
              </h3>
              <ul className="detail__ingredients">
                {card.ingredients.map((ing, i) => (
                  <li key={`${ing.name}-${i}`} className="detail__ing">
                    <span className="detail__ing-dot" />
                    {ing.name}
                  </li>
                ))}
              </ul>
              {card.cuisine && (
                <div className="detail__cuisine">
                  <Globe2 size={14} />
                  Кухня: {card.cuisine}
                </div>
              )}
            </section>
          )}
        </div>

        <div className="detail__actions">
          <button className="detail__btn detail__btn--nope" onClick={onNope}>
            <X size={20} />
            Не нравится
          </button>
          <button className="detail__btn detail__btn--like" onClick={onLike}>
            <Heart size={20} fill="currentColor" />
            Нравится
          </button>
        </div>
      </div>
    </div>
  );
}