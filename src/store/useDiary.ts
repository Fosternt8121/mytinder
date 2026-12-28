import { create } from 'zustand';

/** Запись кино-дневника: просмотр + личная оценка (1–5 звёзд) */
export interface DiaryEntry {
  watched: boolean;
  /** 0 — ещё не оценено */
  rating: number;
  at: number;
}

type Diary = Record<string, DiaryEntry>;

const KEY = 'pairpick.diary.v1';

function load(): Diary {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return {};
}

function persist(diary: Diary) {
  try {
    localStorage.setItem(KEY, JSON.stringify(diary));
  } catch {
    /* ignore */
  }
}

interface DiaryState {
  diary: Diary;
  /** Отметить «посмотрели» / снять отметку */
  toggleWatched: (cardId: string) => void;
  /** Поставить личную оценку 1–5 */
  setRating: (cardId: string, rating: number) => void;
}

export const useDiary = create<DiaryState>((set, get) => ({
  diary: load(),

  toggleWatched: (cardId) => {
    const next = { ...get().diary };
    const prev = next[cardId] ?? { watched: false, rating: 0, at: Date.now() };
    next[cardId] = { ...prev, watched: !prev.watched, at: Date.now() };
    persist(next);
    set({ diary: next });
  },

  setRating: (cardId, rating) => {
    const next = { ...get().diary };
    const prev = next[cardId] ?? { watched: false, rating: 0, at: Date.now() };
    next[cardId] = { ...prev, rating, watched: true, at: Date.now() };
    persist(next);
    set({ diary: next });
  },
}));