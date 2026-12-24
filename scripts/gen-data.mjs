// Генератор датасета: тянет реальные карточки из OMDB (фильмы/сериалы) и TheMealDB (еда).
// Запуск: node scripts/gen-data.mjs  ->  src/data/catalog.json
const OMDB_KEY = 'trilogy';

const MOVIES = [
  'Inception', 'Interstellar', 'The Matrix', 'Titanic', 'La La Land',
  'Avatar', 'Gladiator', 'Joker', 'The Dark Knight', 'Forrest Gump',
  'The Shawshank Redemption', 'Fight Club', 'Pulp Fiction', 'Parasite',
  'Whiplash', 'The Grand Budapest Hotel', 'Coco', 'Up', 'Spirited Away',
  'Your Name', 'The Notebook', 'Slumdog Millionaire',
];

const SERIES = [
  'Breaking Bad', 'Stranger Things', 'Friends', 'The Office', 'Dark',
  'Sherlock', 'The Crown', 'Peaky Blinders', 'Chernobyl', 'Fleabag',
  'Money Heist', 'Wednesday', 'The Witcher', 'Black Mirror',
];

const MEALS = [
  'Rig Joni', 'Chicken Biryani', 'Palak Paneer', 'Butter chicken', 'Lamb Biryani',
  'Katsu chicken curry', 'Apam balik', 'Poutine', 'Sushi', 'Teriyaki chicken',
  'Beef stroganoff', 'Hot and sour soup', 'Lasagne', 'Spaghetti Bolognese',
  'Pizza', 'Margherita pizza', 'Pizza Express Margherita', 'Pad See Ew',
  'Green Curry', 'Red Curry', 'Tom yum goong', 'Massaman Curry',
  'Korean bulgogi', 'Beef bulgogi', 'Ramen', 'Ebi tempura',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function j(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' },
      });
      const text = await res.text();
      return JSON.parse(text);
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

async function meal(name) {
  const d = await j(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(name)}`);
  const m = d.meals && d.meals[0];
  if (!m) return null;
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const n = m[`strIngredient${i}`];
    const meas = m[`strMeasure${i}`];
    if (n && n.trim()) ingredients.push({ name: n.trim(), measure: (meas || '').trim() });
  }
  return {
    kind: 'food',
    title: m.strMeal,
    category: m.strCategory || '',
    cuisine: m.strArea || '',
    poster: m.strMealThumb || '',
    genres: [m.strCategory, m.strArea].filter(Boolean),
    rating: null,
    runtime: '',
    director: '',
    actors: '',
    plot: (m.strInstructions || '').split(/(?:\.|р\.|\n)/)[0].trim().slice(0, 240),
    ingredients,
    youtube: m.strYoutube || '',
    source: m.strSource || '',
  };
}

const movies = [];
for (const t of MOVIES) {
  const c = await omdb(t, 'movie');
  if (c) movies.push(c);
  await sleep(90);
}
const series = [];
for (const t of SERIES) {
  const c = await omdb(t, 'series');
  if (c) series.push(c);
  await sleep(90);
}
const food = [];
for (const t of MEALS) {
  const c = await meal(t);
  if (c) food.push(c);
  await sleep(90);
}

const out = { movies, series, food };
const { writeFileSync } = await import('node:fs');
writeFileSync(new URL('../src/data/catalog.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`movies=${movies.length} series=${series.length} food=${food.length} -> src/data/catalog.json`);