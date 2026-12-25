import { Flame, Radar, Heart, WifiOff } from 'lucide-react';
import type { Category } from '../types';
import type { ConnStatus } from '../sync/transport';
import { CATEGORY_LABEL } from '../data/catalog';

interface Props {
  category: Category;
  onCategory: (c: Category) => void;
  status: ConnStatus;
  onSync: () => void;
}

const TABS: Category[] = ['all', 'movie', 'series', 'food'];

const LABEL: Record<ConnStatus, string> = {
  connecting: 'Ищем пару…',
  online: 'В паре',
  offline: 'Связать',
};

export function Header({ category, onCategory, status, onSync }: Props) {
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <div className="brand">
          <span className="brand__logo">
            <Flame size={20} fill="currentColor" />
          </span>
          <span className="brand__text">
            <span className="brand__name">Находка</span>
            <span className="brand__tag">что посмотреть · что приготовить</span>
          </span>
        </div>

        <div className="topbar__actions">
          <button
            className={`sync-btn sync-btn--${status}`}
            onClick={onSync}
            aria-label="Синхронизация"
          >
            <span className="sync-btn__icon">
              {status === 'online' ? (
                <Heart size={17} fill="currentColor" />
              ) : status === 'connecting' ? (
                <Radar size={17} />
              ) : (
                <WifiOff size={17} />
              )}
              {status === 'connecting' && (
                <span className="sync-btn__ping" aria-hidden="true" />
              )}
            </span>
            <span className="sync-btn__label">{LABEL[status]}</span>
          </button>
        </div>
      </div>

      <nav className="tabs" aria-label="Категории">
        {TABS.map((t) => (
          <button
            key={t}
            className={`tab ${category === t ? 'is-active' : ''}`}
            onClick={() => onCategory(t)}
          >
            {CATEGORY_LABEL[t]}
          </button>
        ))}
      </nav>
    </header>
  );
}