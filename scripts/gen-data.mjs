// Генератор датасета: тянет реальные карточки из OMDB (фильмы/сериалы) и TheMealDB (еда).
// Запуск: node scripts/gen-data.mjs  ->  src/data/catalog.json
const OMDB_KEY = 'trilogy';

const MOVIES = [
  // Культовое / криминал / драма
  'The Shawshank Redemption', 'The Godfather', 'The Godfather Part II', 'Goodfellas',
  'Scarface', "One Flew Over the Cuckoo's Nest", 'Lawrence of Arabia', "Schindler's List",
  'Raiders of the Lost Ark', 'E.T. the Extra-Terrestrial', 'The Silence of the Lambs',
  'Alien', 'Aliens', 'Blade Runner', 'Blade Runner 2049', 'The Terminator',
  'Terminator 2: Judgment Day', 'Ghostbusters', 'Back to the Future', 'Jurassic Park',
  'The Lost World: Jurassic Park', 'Independence Day', 'Armageddon', 'Pearl Harbor',
  'The Matrix', 'The Matrix Reloaded', 'The Matrix Revolutions',
  'Star Wars', 'The Empire Strikes Back', 'Return of the Jedi',
  'Rogue One: A Star Wars Story', 'Solo: A Star Wars Story',
  'Indiana Jones and the Last Crusade', 'The Dark Knight', 'The Dark Knight Rises',
  'Batman Begins', 'Man of Steel', 'Wonder Woman', 'The Suicide Squad', 'The Batman',
  'Iron Man', 'The Avengers', 'Captain America: The Winter Soldier',
  'Guardians of the Galaxy', 'Guardians of the Galaxy Vol. 2', 'Thor: Ragnarok',
  'Black Panther', 'Spider-Man: Homecoming', 'Spider-Man: Far From Home',
  'Spider-Man: No Way Home', 'Spider-Man: Into the Spider-Verse',
  'Spider-Man: Across the Spider-Verse',   'Doctor Strange', 'Deadpool', 'Deadpool 2',
  'Logan',
  'A Beautiful Mind', 'The Green Mile', 'Catch Me If You Can', 'The Wolf of Wall Street',
  'The Departed', 'Django Unchained', 'Inglourious Basterds', 'Kill Bill: Vol. 1',
  'Requiem for a Dream', 'Black Swan', 'The Fighter', 'Silver Linings Playbook',
  'Birdman or (The Unexpected Virtue of Ignorance)', 'Moonlight', 'Manchester by the Sea',
  'Spotlight', 'The Big Short', 'The Social Network', 'The Imitation Game',
  'The Theory of Everything', 'Hidden Figures', 'Ford v Ferrari', 'Rush',
  'Arrival', 'Gravity', 'The Martian', 'The Revenant', 'Mad Max: Fury Road',
  'Dunkirk', 'Tenet', 'Dune', 'Dune: Part Two', 'First Man', 'Children of Men',
  'Edge of Tomorrow', 'Looper', 'Ex Machina', 'Her', 'Lost in Translation',
  'Se7en', 'Zodiac', 'Gone Girl', 'Prisoners', 'Nightcrawler', 'Sicario', 'Memento',
  'Shutter Island', 'The Prestige', 'The Illusionist',
  'Get Out', 'Hereditary', 'It', 'The Conjuring', 'A Quiet Place', 'Smile', 'Talk to Me',
  'The Witch', 'Midsommar', 'Annihilation', 'A Quiet Place Part II',
  'The Hangover', 'Superbad', 'Anchorman', 'Bridesmaids', 'Tropic Thunder',
  'Wedding Crashers', 'Game Night', 'The Nice Guys',
  'Toy Story', 'Toy Story 2', 'Toy Story 3', 'Toy Story 4', 'Finding Nemo',
  'Finding Dory', "Monsters, Inc.", 'Monsters University', 'Inside Out', 'Cars',
  'Ratatouille', 'WALL·E', 'Up', 'Brave', 'Frozen', 'Moana', 'Zootopia',
  'Kung Fu Panda', 'How to Train Your Dragon', 'Despicable Me', 'Shrek', 'Madagascar',
  'Tangled', 'Big Hero 6', 'Wreck-It Ralph', 'The Incredibles', 'Encanto', 'Luca',
  'Soul', 'Onward', 'The Mitchells vs. the Machines', 'Klaus',
  'Puss in Boots: The Last Wish', 'The Super Mario Bros. Movie',
  'Princess Mononoke', "Howl's Moving Castle", 'My Neighbor Totoro', 'Ponyo',
  'The Wind Rises', 'Akira', 'Ghost in the Shell', 'Perfect Blue',
  'Some Like It Hot', 'Vertigo', 'Psycho', 'Rear Window', 'North by Northwest',
  'To Kill a Mockingbird', '12 Angry Men', 'A Clockwork Orange', 'The Shining',
  'Jaws', 'Close Encounters of the Third Kind',
  'Life of Pi', 'Cast Away', 'The Terminal', 'Big Fish',
  'The Curious Case of Benjamin Button', 'There Will Be Blood',
  'No Country for Old Men', 'The Master', 'The Ballad of Buster Scruggs',
  'Amélie', 'The Intouchables', 'Life Is Beautiful', 'Cinema Paradiso',
  'Crouching Tiger, Hidden Dragon', 'Hero', 'Oldboy', 'The Handmaiden',
  'Memories of Murder', 'Burning', 'Shoplifters', 'Drive My Car', 'Anatomy of a Fall',
  'Oppenheimer', 'Barbie', 'Everything Everywhere All at Once', 'The Whale',
  'Top Gun: Maverick', 'The Fabelmans', 'The Banshees of Inisherin', 'Tár',
  'Licorice Pizza', "Don't Look Up", 'The Power of the Dog', 'CODA', 'King Richard',
  'The Menu', 'Knives Out', 'Glass Onion: A Knives Out Mystery',
  'John Wick', 'John Wick: Chapter 4', 'Mission: Impossible - Fallout',
  'Mission: Impossible - Dead Reckoning Part One', 'Baby Driver',
  'City of God', "The King's Speech", 'The Artist', "Pan's Labyrinth", 'Snowpiercer',
  'The Fifth Element', 'Léon: The Professional', 'Unforgiven', 'Million Dollar Baby',
  'American Beauty', 'American History X', 'Whiplash', 'La La Land',
  'Inception', 'Interstellar', 'The Matrix', 'Titanic', 'Avatar', 'Gladiator',
  'Joker', 'Forrest Gump', 'Pulp Fiction', 'Parasite', 'The Grand Budapest Hotel',
  'Coco', 'Spirited Away', 'Your Name', 'The Notebook', 'Slumdog Millionaire',
  'The Lord of the Rings: The Fellowship of the Ring',
  'The Lord of the Rings: The Two Towers',
  'The Lord of the Rings: The Return of the King',
  'The Hobbit: An Unexpected Journey',
  "Harry Potter and the Sorcerer's Stone",
  'Pirates of the Caribbean: The Curse of the Black Pearl',
  'National Treasure', 'The Mummy',
];

const SERIES = [
  'Breaking Bad', 'Better Call Saul', 'Stranger Things', 'Friends', 'The Office',
  'Dark', 'Sherlock', 'The Crown', 'Peaky Blinders', 'Chernobyl', 'Fleabag',
  'Money Heist', 'Wednesday', 'The Witcher', 'Black Mirror',
  'The Sopranos', 'The Wire', 'Band of Brothers', 'Generation Kill',
  'Game of Thrones', 'House of the Dragon',
  'Lost', 'Fringe', 'The Expanse', 'Battlestar Galactica', 'Westworld',
  'Mr. Robot', 'Severance', 'Mindhunter', 'Ozark',
  'The Mandalorian', 'Loki', 'WandaVision',
  'The Boys', 'Invincible', 'Arcane', 'Cyberpunk: Edgerunners',
  'Rick and Morty', 'BoJack Horseman',
  'Parks and Recreation', 'Brooklyn Nine-Nine', 'New Girl', 'Scrubs',
  'How I Met Your Mother', 'The Big Bang Theory', 'Modern Family',
  'Arrested Development', 'Curb Your Enthusiasm', 'Veep',
  'Dopesick', 'The Dropout', 'Unbelievable',
  "The Queen's Gambit", 'The Night Of',
  'Mare of Easttown', 'Sharp Objects', 'Big Little Lies',
  'True Detective', 'Fargo', 'Justified',
  'Vikings', 'The Last Kingdom', 'The Great', 'Bridgerton',
  'Sex Education', 'Heartstopper',
  'The Umbrella Academy', 'Alice in Borderland', 'Squid Game',
  'The Haunting of Hill House', 'The Haunting of Bly Manor',
  'The Walking Dead', 'The Last of Us',
  'For All Mankind', 'Manifest',
  'The Good Place', "Schitt's Creek", 'Ted Lasso',
  'What We Do in the Shadows', 'The Marvelous Mrs. Maisel',
  'Slow Horses', 'Reacher', 'The Lincoln Lawyer',
];

const FOOD_CATEGORIES = [
  'Beef', 'Chicken', 'Dessert', 'Lamb', 'Miscellaneous', 'Pork', 'Seafood',
  'Side', 'Starter', 'Vegan', 'Breakfast', 'Goat', 'Pasta', 'Soup',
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
  // Отбрасываем мусорные записи (реакции на трейлеры, клипы и т.п.)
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

function mapMeal(m) {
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

async function mealById(id) {
  const d = await j(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${id}`);
  return mapMeal(d.meals && d.meals[0]);
}

const movies = [];
const seenMovie = new Set();
for (const t of MOVIES) {
  const c = await omdb(t, 'movie');
  if (c && !seenMovie.has(c.title)) {
    seenMovie.add(c.title);
    movies.push(c);
  }
  await sleep(90);
}
const series = [];
const seenSeries = new Set();
for (const t of SERIES) {
  const c = await omdb(t, 'series');
  if (c && !seenSeries.has(c.title)) {
    seenSeries.add(c.title);
    series.push(c);
  }
  await sleep(90);
}

// Еда: все блюда из категорий TheMealDB, дедупликация по idMeal
const seen = new Set();
const food = [];
for (const cat of FOOD_CATEGORIES) {
  const list = await j(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${encodeURIComponent(cat)}`);
  for (const item of list.meals || []) {
    if (seen.has(item.idMeal)) continue;
    seen.add(item.idMeal);
    const c = await mealById(item.idMeal);
    if (c) food.push(c);
    await sleep(110);
  }
}

const out = { movies, series, food };
const { writeFileSync } = await import('node:fs');
writeFileSync(new URL('../src/data/catalog.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`movies=${movies.length} series=${series.length} food=${food.length} -> src/data/catalog.json`);