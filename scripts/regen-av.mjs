// Разовый скрипт: перегенерировать только фильмы/сериалы (с фильтром мусора и дедупом),
// еда берётся из текущего catalog.json без изменений.
const OMDB_KEY = 'trilogy';
import { readFileSync, writeFileSync } from 'node:fs';

const existing = JSON.parse(readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));

// Список из gen-data.mjs — держим в одном месте
const src = readFileSync(new URL('./gen-data.mjs', import.meta.url), 'utf8');
const grab = (name) => {
  const m = src.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
  return eval('[' + m[1] + ']');
};
const MOVIES = grab('MOVIES');
const SERIES = grab('SERIES');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function j(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' } });
      return JSON.parse(await res.text());
    } catch (e) {
      if (i === tries - 1) throw e;
      await sleep(400 * (i + 1));
    }
  }
}

async function omdb(title, type) {
  const q = `https://www.omdbapi.com/?t=${encodeURIComponent(title)}&type=${type}&apikey=${OMDB_KEY}&plot=short`;
  const d = await j(q);
  if (d.Response === 'False') return null;
  const bad = /react|trailer|clip|episode|short|special|netflix:|behind the scenes/i;
  if (bad.test(d.Title) || bad.test(d.Type)) return null;
  return {
    kind: type === 'series' ? 'series' : 'movie',
    title: d.Title,
    year: (d.Year || '').replace(/–/g, '-'),
    poster: d.Poster && d.Poster !== 'N/A' ? d.Poster : '',
    genres: (d.Genre || '').split(',').map((s) => s.trim()).filter(Boolean),
    rating: d.imdbRating && d.imdbRating !== 'N/A' ? Number(d.imdbRating) : null,
    runtime: d.Runtime && d.Runtime !== 'N/A' ? d.Runtime : '',
    director: d.Director && d.Director !== 'N/A' ? d.Director : '',
    actors: d.Actors && d.Actors !== 'N/A' ? d.Actors : '',
    plot: d.Plot && d.Plot !== 'N/A' ? d.Plot : '',
  };
}

const movies = [];
const seenMovie = new Set();
for (const t of MOVIES) {
  const c = await omdb(t, 'movie');
  if (c && !seenMovie.has(c.title)) { seenMovie.add(c.title); movies.push(c); }
  await sleep(90);
}
const series = [];
const seenSeries = new Set();
for (const t of SERIES) {
  const c = await omdb(t, 'series');
  if (c && !seenSeries.has(c.title)) { seenSeries.add(c.title); series.push(c); }
  await sleep(90);
}

const out = { movies, series, food: existing.food };
writeFileSync(new URL('../src/data/catalog.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`movies=${movies.length} series=${series.length} food=${out.food.length}`);