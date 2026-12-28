import { Heart, Film, Tv, ChefHat, Trash2, Star, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../store/useApp';
import { useDiary } from '../store/useDiary';
import { CARD_BY_ID, KIND_LABEL } from '../data/catalog';

const ICON = { movie: Film, series: Tv, food: ChefHat } as const;

export function MatchList() {
  const matches = useApp((s) => s.state.matches);
  const reset = useApp((s) => s.resetSession);
  const diary = useDiary((s) => s.diary);
  const setRating = useDiary((s) => s.setRating);
  const toggleWatched = useDiary((s) => s.toggleWatched);

  if (matches.length === 0) {
    return (
      <div className="matches matches--empty">
        <div className="matches__empty-icon">
          <Heart size={22} />
        </div>
        <b>Пока ни одной находки</b>
        <p>Лайкайте вместе — когда оба выберут одно и то же, здесь появится совпадение.</p>
      </div>
    );
  }

  const watchedCount = matches.filter((m) => diary[m.cardId]?.watched).length;

  return (
    <div className="matches">
      <div className="matches__head">
        <span>
          <Heart size={14} fill="currentColor" /> Находки · {matches.length}
          {watchedCount > 0 && (
            <em className="matches__watched"> · посмотрели {watchedCount}</em>
          )}
        </span>
        <button className="matches__reset" onClick={reset} title="Сбросить сессию">
          <Trash2 size={13} /> Сбросить
        </button>
      </div>
      <ul className="matches__list">
        {matches.map((m) => {
          const card = CARD_BY_ID[m.cardId];
          const Icon = ICON[m.kind];
          const entry = diary[m.cardId];
          const rating = entry?.rating ?? 0;
          return (
            <li key={m.id} className="match-row">
              <div
                className="match-row__poster"
                style={{ backgroundImage: `url(${m.poster})` }}
              />
              <div className="match-row__text">
                <b>{m.title}</b>
                <span>
                  <Icon size={11} /> {KIND_LABEL[m.kind]}
                  {card?.year ? ` · ${card.year}` : ''}
                  {card?.cuisine ? ` · ${card.cuisine}` : ''}
                </span>
                <span className="match-row__diary">
                  <span className="match-stars" role="radiogroup" aria-label="Оценка">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        className={n <= rating ? 'is-on' : ''}
                        onClick={() => setRating(m.cardId, n)}
                        title={`Оценка ${n}`}
                      >
                        <Star size={13} fill={n <= rating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </span>
                  <button
                    type="button"
                    className={entry?.watched ? 'match-row__watched is-on' : 'match-row__watched'}
                    onClick={() => toggleWatched(m.cardId)}
                    title={entry?.watched ? 'Снять отметку «посмотрели»' : 'Отметить «посмотрели»'}
                  >
                    {entry?.watched ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                </span>
              </div>
              <span className="match-row__when">
                {new Date(m.at).toLocaleDateString('ru-RU', {
                  day: '2-digit',
                  month: 'short',
                })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}