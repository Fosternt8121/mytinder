import { useCallback, useState } from 'react';
import { useApp } from './store/useApp';
import { Header } from './components/Header';
import { SwipeDeck } from './components/SwipeDeck';
import { ActionBar } from './components/ActionBar';
import { MatchList } from './components/MatchList';
import { MatchOverlay } from './components/MatchOverlay';
import { ConnectionOverlay } from './components/ConnectionOverlay';
import { SyncPanel } from './components/SyncPanel';
import { CardDetail } from './components/CardDetail';
import type { Card, Category } from './types';

export default function App() {
  const category = useApp((s) => s.category);
  const setCategory = useApp((s) => s.setCategory);
  const deck = useApp((s) => s.deck);
  const swipe = useApp((s) => s.swipe);
  const matchOverlay = useApp((s) => s.matchOverlay);
  const dismissMatch = useApp((s) => s.dismissMatch);
  const connStatus = useApp((s) => s.connStatus);
  const foundOverlay = useApp((s) => s.foundOverlay);
  const dismissFound = useApp((s) => s.dismissFound);
  const pending = useApp((s) => s.pending);

  const [showSync, setShowSync] = useState(false);
  const [tab, setTab] = useState<'swipe' | 'matches'>('swipe');
  const [detail, setDetail] = useState<Card | null>(null);

  const top = deck[0];

  const handleSwipe = useCallback(
    (id: string, like: boolean) => swipe(id, like),
    [swipe],
  );

  const changeCategory = (c: Category) => {
    setCategory(c);
    setTab('swipe');
  };

  /** Решение из детальной карточки: свайп + закрыть окно */
  const decideFromDetail = (like: boolean) => {
    if (!detail) return;
    swipe(detail.id, like);
    setDetail(null);
  };

  return (
    <>
      <div className="app-bg" aria-hidden="true" />
      <div className="app-bg__glow app-bg__glow--1" aria-hidden="true" />
      <div className="app-bg__glow app-bg__glow--2" aria-hidden="true" />

      <div className="app">
        <Header
          category={category}
          onCategory={changeCategory}
          status={connStatus}
          onSync={() => setShowSync(true)}
        />

        <main className="layout">
          <section className="stage">
            <div className="stage__switch">
              <button
                className={tab === 'swipe' ? 'is-active' : ''}
                onClick={() => setTab('swipe')}
              >
                Свайпы
              </button>
              <button
                className={tab === 'matches' ? 'is-active' : ''}
                onClick={() => setTab('matches')}
              >
                Находки
              </button>
            </div>

            {tab === 'swipe' ? (
              <>
                {pending && !matchOverlay && (
                  <div className="pending">
                    <span className="pending__dot" />
                    Лайк отправлен — ждём ответ партнёра…
                  </div>
                )}
                <SwipeDeck cards={deck} onSwipe={handleSwipe} onOpen={setDetail} />
                <ActionBar
                  card={top}
                  onLike={() => top && handleSwipe(top.id, true)}
                  onNope={() => top && handleSwipe(top.id, false)}
                  onInfo={() => top && setDetail(top)}
                />
              </>
            ) : (
              <MatchList />
            )}
          </section>

          <aside className="side">
            <MatchList />
          </aside>
        </main>
      </div>

      {matchOverlay && <MatchOverlay match={matchOverlay} onClose={dismissMatch} />}
      {foundOverlay && <ConnectionOverlay onClose={dismissFound} />}
      {detail && (
        <CardDetail
          card={detail}
          onClose={() => setDetail(null)}
          onLike={() => decideFromDetail(true)}
          onNope={() => decideFromDetail(false)}
        />
      )}
      {showSync && <SyncPanel onClose={() => setShowSync(false)} />}
    </>
  );
}