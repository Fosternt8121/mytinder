import { create } from 'zustand';
import type {
  Card,
  Category,
  Match,
  Side,
  SyncMessage,
  SyncState,
  CardState,
} from '../types';
import { CARDS, CARD_BY_ID, emptyState, pickDeck } from '../data/catalog';
import {
  createLocalTransport,
  createMultiTransport,
  type Transport,
  type ConnStatus,
} from '../sync/transport';
import { AutoSyncTransport } from '../sync/autosync';

const STORAGE_KEY = 'pairpick.state.v1';
const IDENTITY_KEY = 'pairpick.identity.v1';

function loadState(): SyncState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...emptyState(), ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return emptyState();
}

function loadIdentity(): { id: string; name: string } {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  const id = Math.random().toString(36).slice(2, 10);
  const identity = { id, name: 'Партнёр' };
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
  return identity;
}

interface AppState {
  me: { id: string; name: string };
  state: SyncState;
  category: Category;
  deck: Card[];
  /** Оверлей «Находка» — совпало */
  matchOverlay: Match | null;
  /** Ожидание: лайкнул, но ждём второго */
  pending: string | null;
  transport: Transport | null;
  connStatus: ConnStatus;
  mode: 'local' | 'p2p';
  /** Оверлей «вы нашлись» — показывается при первом соединении с партнёром */
  foundOverlay: boolean;

  // actions
  setCategory: (c: Category) => void;
  swipe: (cardId: string, like: boolean) => void;
  dismissMatch: () => void;
  dismissFound: () => void;
  resetSession: () => void;
  connect: (mode: 'local' | 'p2p', transport: Transport) => void;
  disconnect: () => void;
  receive: (msg: SyncMessage) => void;
  setStatus: (s: ConnStatus) => void;
  setName: (name: string) => void;
}

function persist(state: SyncState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

/** ID карточек, по которым я уже принял решение (лайк/дизлайк) или которые уже в находках. */
function seenIds(state: SyncState): Set<string> {
  const ids = new Set(state.matches.map((m) => m.cardId));
  for (const [id, cs] of Object.entries(state.cards)) {
    if (cs.likedBy.includes('me') || cs.passedBy.includes('me')) ids.add(id);
  }
  return ids;
}

/** Применяет лайк/дизлайк к состоянию и возвращает true, если произошла «Находка». */
function applySwipe(
  state: SyncState,
  cardId: string,
  side: Side,
  like: boolean,
): { state: SyncState; match: Match | null } {
  const card = CARD_BY_ID[cardId];
  if (!card) return { state, match: null };

  const prev: CardState = state.cards[cardId] ?? { likedBy: [], passedBy: [] };
  const next: CardState = {
    likedBy: prev.likedBy.includes(side) ? prev.likedBy : [...prev.likedBy, side],
    passedBy: like
      ? prev.passedBy.filter((s) => s !== side)
      : prev.passedBy.includes(side)
        ? prev.passedBy
        : [...prev.passedBy, side],
  };

  const bothLiked = next.likedBy.includes('me') && next.likedBy.includes('partner');
  let match: Match | null = null;

  if (bothLiked && !state.matches.some((m) => m.cardId === cardId)) {
    match = {
      id: `${cardId}-${Date.now()}`,
      cardId,
      kind: card.kind,
      title: card.title,
      poster: card.poster,
      at: Date.now(),
      by: side,
    };
  }

  const next2: SyncState = {
    cards: { ...state.cards, [cardId]: next },
    matches: match ? [match, ...state.matches] : state.matches,
    rev: state.rev + 1,
  };
  return { state: next2, match };
}

const initialState = loadState();

export const useApp = create<AppState>((set, get) => ({
  me: loadIdentity(),
  state: initialState,
  category: 'all',
  deck: pickDeck('all', seenIds(initialState)),
  matchOverlay: null,
  pending: null,
  transport: null,
  connStatus: 'offline',
  mode: 'local',
  foundOverlay: false,

  setCategory: (category) => {
    set({ category, deck: pickDeck(category, seenIds(get().state)) });
  },

  swipe: (cardId, like) => {
    const { state, transport, me, deck, category } = get();
    const side: Side = 'me';

    const { state: next, match } = applySwipe(state, cardId, side, like);
    persist(next);

    // Из колоды убираем карточку и всё, по чему я уже голосовал (лайк/дизлайк),
    // иначе дизлайкнутые возвращались после подгрузки похожих
    const seen = seenIds(next);
    let nextDeck = deck.filter((c) => c.id !== cardId && !seen.has(c.id));

    if (like && !match) {
      // Показываем похожее: подкидываем карточки того же направления вперёд
      const card = CARD_BY_ID[cardId];
      if (card) {
        const exclude = new Set([...seen, ...nextDeck.map((c) => c.id)]);
        const similar = pickDeck(card.kind, exclude, cardId);
        nextDeck = [...similar, ...nextDeck];
      }
    }

    // Догружаем колоду, если опустела (только непросмотренные)
    if (nextDeck.length === 0) {
      nextDeck = pickDeck(category, seen);
    }

    set({
      state: next,
      deck: nextDeck,
      pending: like ? cardId : null,
      matchOverlay: match ?? null,
    });

    // Отправляем свайп партнёру
    transport?.send({ type: 'swipe', from: me.id, cardId, like, side });
  },

  dismissMatch: () => set({ matchOverlay: null }),

  dismissFound: () => set({ foundOverlay: false }),

  resetSession: () => {
    const fresh = emptyState();
    persist(fresh);
    set({
      state: fresh,
      matchOverlay: null,
      pending: null,
      deck: pickDeck(get().category, new Set()),
    });
    get().transport?.send({ type: 'state', from: get().me.id, state: fresh });
  },

  connect: (mode, transport) => {
    get().transport?.close();
    transport.onStatus((s) => {
      const prev = get().connStatus;
      set({ connStatus: s });
      // Партнёр появился (или связь восстановилась) — обменяемся состоянием
      if (s === 'online' && prev !== 'online') {
        transport.send({ type: 'hello', from: get().me.id, name: get().me.name });
        transport.send({ type: 'state', from: get().me.id, state: get().state });
      }
    });
    transport.onMessage((msg) => get().receive(msg));
    set({ transport, mode });
    transport.send({ type: 'hello', from: get().me.id, name: get().me.name });
    transport.send({ type: 'state', from: get().me.id, state: get().state });
  },

  disconnect: () => {
    get().transport?.close();
    set({ transport: null, connStatus: 'offline' });
  },

  receive: (msg) => {
    const { state } = get();
    switch (msg.type) {
      case 'swipe': {
        const side: Side = msg.from === get().me.id ? 'me' : 'partner';
        // Свайп, сделанный на другом устройстве — применяем от лица партнёра
        const partnerSide: Side = side === 'me' ? 'partner' : 'me';
        const { state: next, match } = applySwipe(state, msg.cardId, partnerSide, msg.like);
        persist(next);
        set({
          state: next,
          matchOverlay: match ?? get().matchOverlay,
        });
        break;
      }
      case 'state': {
        // Партнёр прислал полное состояние — мержим по rev
        if (msg.state.rev > state.rev) {
          persist(msg.state);
          const seen = seenIds(msg.state);
          set({
            state: msg.state,
            deck: get().deck.filter((c) => !seen.has(c.id)),
          });
        }
        break;
      }
      case 'hello':
      case 'ping': {
        // Отвечаем своим состоянием, чтобы новый участник синхронизировался
        get().transport?.send({ type: 'state', from: get().me.id, state: get().state });
        break;
      }
    }
  },

  setStatus: (s) => set({ connStatus: s }),

  setName: (name) => {
    const me = { ...get().me, name: name || 'Партнёр' };
    localStorage.setItem(IDENTITY_KEY, JSON.stringify(me));
    set({ me });
  },
}));

// Автоподключение: устройства находят друг друга сами, без кодов и паролей.
// BroadcastChannel синхронизирует вкладки одного браузера, AutoSyncTransport —
// реальные устройства через публичные ретрансляторы (P2P WebRTC).
function bootstrap() {
  const local =
    typeof BroadcastChannel !== 'undefined' ? createLocalTransport('pairpick-sync') : null;

  const auto = new AutoSyncTransport({
    onPartnerFound: () => {
      // Эффект «вы нашлись» — только при первом соединении с партнёром.
      // Показываем напрямую: подписка на статус может ещё не обновиться.
      useApp.setState({ foundOverlay: true });
      if (navigator.vibrate) navigator.vibrate([40, 60, 120]);
    },
  });

  const transports = local ? [local, auto] : [auto];
  // Статус пары берём от P2P-автопоиска, чтобы честно показывать «в поиске» / «в паре»
  const multi = createMultiTransport(transports, auto);
  useApp.getState().connect('p2p', multi);
}

if (typeof window !== 'undefined') {
  bootstrap();
}

/** Все карточки для отладки/списка */
export const ALL_CARDS = CARDS;