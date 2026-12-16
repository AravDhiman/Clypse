require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const DATA_PATH = path.join(__dirname, '..', '..', 'database', 'additional-movies.json');
const LOCK_NAME = 'clypse:seed:additional-movies';
const GENRES = new Set([
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'Historical',
  'Horror',
  'Mystery',
  'Psychological Thriller',
  'Romance',
  'Romantic Comedy',
  'Sci-Fi',
  'Superhero',
  'Thriller'
]);

function loadMovies() {
  const movies = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  if (!Array.isArray(movies) || movies.length < 100 || movies.length > 150) {
    throw new Error('Additional movie data must contain between 100 and 150 records.');
  }

  const titles = new Set();
  for (const movie of movies) {
    const titleKey = movie.title?.trim().toLocaleLowerCase();
    if (!titleKey || titles.has(titleKey)) {
      throw new Error(`Missing or duplicate movie title: ${movie.title || '(empty)'}`);
    }
    titles.add(titleKey);

    if (!GENRES.has(movie.genre)) throw new Error(`Unsupported genre for "${movie.title}".`);
    if (!movie.description || !movie.director || !movie.cast) {
      throw new Error(`Missing required movie metadata for "${movie.title}".`);
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(movie.release_date)
      || !Number.isFinite(movie.rating)
      || movie.rating < 0
      || movie.rating > 10
      || !Number.isInteger(movie.runtime)
      || movie.runtime < 1
      || !Number.isInteger(movie.popularity)
      || ![0, 1].includes(movie.is_trending)
    ) {
      throw new Error(`Invalid release date, rating, runtime, popularity, or trend flag for "${movie.title}".`);
    }
  }
  return movies;
}

function artworkUrl(width, height, title) {
  const artworkTitle = encodeURIComponent(title).replace(/%20/g, '+');
  return `https://placehold.co/${width}x${height}/141414/e8c468?text=${artworkTitle}&font=playfair-display`;
}

async function seedAdditionalMovies() {
  const movies = loadMovies();
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'clypse'
  });

  const insertSql = `INSERT INTO movies
    (title, description, release_date, rating, runtime, poster_url, backdrop_url,
     genre, director, \`cast\`, popularity, is_trending, is_featured)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0
    WHERE NOT EXISTS (SELECT 1 FROM movies WHERE title = ?)`;

  let inserted = 0;
  let skipped = 0;
  let transactionStarted = false;
  let lockAcquired = false;

  try {
    const [lockRows] = await connection.query('SELECT GET_LOCK(?, 10) AS acquired', [LOCK_NAME]);
    lockAcquired = Number(lockRows[0]?.acquired) === 1;
    if (!lockAcquired) throw new Error('Could not acquire the additional movie seed lock.');

    const [beforeRows] = await connection.query('SELECT COUNT(*) AS total FROM movies');
    await connection.beginTransaction();
    transactionStarted = true;

    for (const movie of movies) {
      const [result] = await connection.execute(insertSql, [
        movie.title,
        movie.description,
        movie.release_date,
        movie.rating,
        movie.runtime,
        artworkUrl(600, 900, movie.title),
        artworkUrl(1600, 900, movie.title),
        movie.genre,
        movie.director,
        movie.cast,
        movie.popularity,
        movie.is_trending,
        movie.title
      ]);
      if (result.affectedRows === 1) inserted += 1;
      else skipped += 1;
    }

    await connection.commit();
    transactionStarted = false;
    const [afterRows] = await connection.query('SELECT COUNT(*) AS total FROM movies');
    console.log(
      `[seed:additional] ${inserted} inserted, ${skipped} existing titles skipped; `
      + `movie count ${beforeRows[0].total} -> ${afterRows[0].total}.`
    );
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    try {
      if (lockAcquired) {
        await connection.query('SELECT RELEASE_LOCK(?)', [LOCK_NAME]);
      }
    } finally {
      await connection.end();
    }
  }
}

seedAdditionalMovies().catch((error) => {
  console.error('[seed:additional] Failed:', error.message);
  process.exitCode = 1;
});
