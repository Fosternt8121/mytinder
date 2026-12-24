export type Kind = 'movie' | 'series' | 'food';

export type Category = Kind | 'all';

export interface Ingredient {
  name: string;
  measure: string;
}

export interface Card {
  id: string;
  kind: Kind;
  title: string;
  year?: string;
  poster: string;
  genres: string[];
  rating: number | null;
  runtime?: string;
  director?: string;
  actors?: string;
  plot: string;
  category?: string;
  cuisine?: string;
  ingredients?: Ingredient[];
  youtube?: string;
  source?: string;
}

/** Кто из двоих поставил лайк */
export type Side = 'me' | 'partner';

export interface Swipe {
  side: Side;
  like: boolean;
  at: number;
}

/** Состояние карточки в сессии двоих */
export interface CardState {
  likedBy: Side[];
  passedBy: Side[];
}

export type Match = {
  id: string;
  cardId: string;
  kind: Kind;
  title: string;
  poster: string;
  at: number;
  by: Side;
};

export interface SyncState {
  /** cardId -> состояние с обеих сторон */
  cards: Record<string, CardState>;
  matches: Match[];
  rev: number;
}

export type SyncMessage =
  | { type: 'hello'; from: string; name: string }
  | { type: 'state'; from: string; state: SyncState }
  | { type: 'swipe'; from: string; cardId: string; like: boolean; side: Side }
  | { type: 'ping'; from: string; name: string };