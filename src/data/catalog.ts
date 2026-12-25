import catalog from './catalog.json';
import type { Card, Category } from '../types';
import { translateGenre, translateGenres } from './translate';
import { translateIngredient } from './ingredients-ru';
import { RU_TITLE, RU_PLOT } from './ru';
import { FOOD_RU } from './food-ru';

const raw = catalog as unknown as {
  movies: Omit<Card, 'id' | 'kind'>[];
  series: Omit<Card, 'id' | 'kind'>[];
  food: Omit<Card, 'id' | 'kind'>[];
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-zа-я0-9]+/gi, '-')
    .replace(/(^-|-$)/g, '');

/** Русификация карточки: название, жанры, описание, ингредиенты */
function localize(c: Omit<Card, 'id' | 'kind'>): Omit<Card, 'id' | 'kind'> {
  const out: Omit<Card, 'id' | 'kind'> = { ...c };
  out.genres = translateGenres(c.genres);
  if (RU_TITLE[c.title]) out.title = RU_TITLE[c.title];
  else if (FOOD_RU[c.title]) out.title = FOOD_RU[c.title];
  if (RU_PLOT[c.title]) out.plot = RU_PLOT[c.title];
  if (c.cuisine) out.cuisine = translateGenre(c.cuisine);
  if (c.category) out.category = translateGenre(c.category);
  if (c.runtime) out.runtime = c.runtime.replace(/\s*min$/i, ' мин');
  if (c.ingredients) {
    out.ingredients = c.ingredients.map((i) => ({
      name: translateIngredient(i.name),
      measure: '',
    }));
  }
  return out;
}

export const CARDS: Card[] = [
  ...raw.movies.map((c) => ({ ...localize(c), id: `m-${slug(c.title)}`, kind: 'movie' as const })),
  ...raw.series.map((c) => ({ ...localize(c), id: `s-${slug(c.title)}`, kind: 'series' as const })),
  ...raw.food.map((c) => ({ ...localize(c), id: `f-${slug(c.title)}`, kind: 'food' as const })),
];

export const CARD_BY_ID: Record<string, Card> = Object.fromEntries(
  CARDS.map((c) => [c.id, c]),
);

export const KIND_LABEL: Record<Card['kind'], string> = {
  movie: 'Фильм',
  series: 'Сериал',
  food: 'Еда',
};

export const CATEGORY_LABEL: Record<Category, string> = {
  all: 'Всё',
  movie: 'Фильмы',
  series: 'Сериалы',
  food: 'Еда',
};

/** Карточки категории + похожие по жанрам/кухне (для подбора после лайка) */
export function pickDeck(category: Category, exclude: Set<string>, seedId?: string): Card[] {
  const pool = CARDS.filter((c) => (category === 'all' ? true : c.kind === category));
  const seed = seedId ? CARD_BY_ID[seedId] : undefined;

  const score = (c: Card) => {
    if (!seed) return 0;
    const shared = c.genres.filter((g) => seed.genres.includes(g)).length;
    const sameCuisine = seed.cuisine && seed.cuisine === c.cuisine ? 3 : 0;
    const sameKind = seed.kind === c.kind ? 1 : 0;
    return shared * 2 + sameCuisine + sameKind;
  };

  const available = pool.filter((c) => !exclude.has(c.id) && c.id !== seedId);
  const sorted = [...available].sort((a, b) => score(b) - score(a));

  // Перемешиваем верхние слои, чтобы колода не была детерминированной
  const head = sorted.slice(0, 6);
  const rest = sorted.slice(6);
  shuffle(head);

  return seed ? [...head, ...rest] : shuffle([...sorted]);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const emptyState = () => ({ cards: {}, matches: [], rev: 0 });