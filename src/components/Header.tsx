import { Flame, Link2, Wifi, WifiOff } from 'lucide-react';
import type { Category } from '../types';
import { CATEGORY_LABEL } from '../data/catalog';

interface Props {
  category: Category;
  onCategory: (c: Category) => void;
  online: boolean;
  onSync: () => void;
}

const TABS: Category[] = ['all', 'movie', 'series', 'food'];

export function Header({ category, onCategory, online, onSync }: Props) {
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
            className={`sync-btn ${online ? 'is-online' : ''}`}
            onClick={onSync}
            aria-label="Синхронизация"
          >
            {online ? <Wifi size={17} /> : <WifiOff size={17} />}
            <span className="sync-btn__label">{online ? 'В паре' : 'Связать'}</span>
          </button>
          <span className="topbar__link" title="Синхронизация без сервера">
            <Link2 size={15} />
          </span>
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