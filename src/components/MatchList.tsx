import { Heart, Film, Tv, ChefHat, Trash2 } from 'lucide-react';
import { useApp } from '../store/useApp';
import { CARD_BY_ID, KIND_LABEL } from '../data/catalog';

const ICON = { movie: Film, series: Tv, food: ChefHat } as const;

export function MatchList() {
  const matches = useApp((s) => s.state.matches);
  const reset = useApp((s) => s.resetSession);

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

  return (
    <div className="matches">
      <div className="matches__head">
        <span>
          <Heart size={14} fill="currentColor" /> Находки · {matches.length}
        </span>
        <button className="matches__reset" onClick={reset} title="Сбросить сессию">
          <Trash2 size={13} /> Сбросить
        </button>
      </div>
      <ul className="matches__list">
        {matches.map((m) => {
          const card = CARD_BY_ID[m.cardId];
          const Icon = ICON[m.kind];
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