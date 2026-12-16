require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

const REVIEWERS = [
  'MiraFrame', 'NoahReels', 'AshaAfterCredits', 'TheoOnFilm', 'LenaLens',
  'RaviRewatches', 'IrisInTheaters', 'MiloMovieNotes', 'NinaNightScreen',
  'SamSceneStealer', 'ZoyaPopcorn', 'EliCutToTheChase', 'TaraFilmJournal',
  'ArunWideShot', 'BeaBoxOffice', 'JulesTheViewer', 'KianCinemaClub',
  'RheaStoryFirst', 'OmarOpeningNight', 'JuneOnTheCouch', 'DevFrameByFrame',
  'AnyaReelTalk', 'FelixFinalCut', 'MayaMatinee', 'RohanScreenTime',
  'CleoCreditsRoll', 'IshanMovieMood', 'WrenWatchlist', 'NoraPlotPoints',
  'AviFilmFan', 'SanaSecondTake', 'LeoLateShow', 'PiaPictureHouse',
  'EzraTheaterNotes', 'TessMovieNight', 'KabirSceneByScene'
];

const GENRE_ANGLES = {
  Action: 'the action is clear and has real momentum',
  Adventure: 'the journey feels expansive without losing its heart',
  Animation: 'the visual details reward paying attention',
  Comedy: 'the jokes feel character-driven rather than forced',
  Crime: 'the investigation keeps its tension without giving everything away',
  Documentary: 'the subject is handled with curiosity instead of easy answers',
  Drama: 'the quieter character moments carry the most weight',
  Family: 'it finds a warm note that works across generations',
  Fantasy: 'the world-building feels lived in, not just explained',
  Historical: 'the period details support the story rather than overwhelm it',
  Horror: 'the atmosphere does more than rely on jump scares',
  Mystery: 'the clues make more sense on reflection',
  Romance: 'the relationship develops with a welcome amount of patience',
  'Romantic Comedy': 'the chemistry sells both the laughs and the tender scenes',
  'Sci-Fi': 'the speculative idea stays connected to human choices',
  Superhero: 'the hero feels like a person before a symbol',
  Thriller: 'the suspense builds steadily instead of rushing to the reveal',
  'Psychological Thriller': 'the uncertainty is unsettling in the best way'
};

function hashMovieId(id) {
  return (Number(id) * 2654435761) >>> 0;
}

function reviewTimestamp(releaseDate, reviewId, today) {
  const releaseDay = String(releaseDate || '').slice(0, 10);
  const releaseMs = Date.parse(`${releaseDay}T00:00:00.000Z`);
  const todayMs = Date.parse(`${today}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(releaseDay)
    || !Number.isFinite(releaseMs)
    || !Number.isFinite(todayMs)
  ) {
    throw new Error(`Invalid release date or current date for review ${reviewId}.`);
  }
  if (releaseMs > todayMs) return null;

  const windowStart = new Date(todayMs);
  windowStart.setUTCFullYear(windowStart.getUTCFullYear() - 5);
  const firstDayMs = Math.max(releaseMs, windowStart.getTime());
  const availableDays = Math.floor((todayMs - firstDayMs) / 86400000) + 1;
  const seed = hashMovieId(reviewId);
  const reviewDay = new Date(firstDayMs + (seed % availableDays) * 86400000);
  const secondsAfterEightAm = hashMovieId(Number(reviewId) + 971) % (13 * 60 * 60);
  const secondsSinceMidnight = (8 * 60 * 60) + secondsAfterEightAm;
  const time = [
    String(Math.floor(secondsSinceMidnight / 3600)).padStart(2, '0'),
    String(Math.floor((secondsSinceMidnight % 3600) / 60)).padStart(2, '0'),
    String(secondsSinceMidnight % 60).padStart(2, '0')
  ].join(':');

  return `${reviewDay.toISOString().slice(0, 10)} ${time}`;
}

function makeReview(movie, index, seed) {
  const title = String(movie.title).slice(0, 90);
  const genre = String(movie.genre || 'Drama').split(',')[0].trim();
  const angle = GENRE_ANGLES[genre] || 'the story keeps a strong sense of atmosphere';
  const premise = String(movie.description || 'the story takes an unexpected direction')
    .replace(/\s+/g, ' ')
    .split(/[.!?]/)[0]
    .slice(0, 100)
    .trim();
  const voices = [
    `The setup in "${title}" caught my attention: ${premise}. ${angle}, and the cast makes the quieter scenes feel earned.`,
    `I went in expecting a straightforward ${genre.toLowerCase()} and got more character work than I expected. "${title}" has a slow patch, but ${angle}.`,
    `That first-act premise really works here. "${title}" is at its best when it lets the story breathe; ${angle}.`,
    `A solid watch. The premise gives "${title}" a clear direction, and ${angle}. I wanted a little more from the final stretch, though.`,
    `I liked the mood of "${title}" more than I expected to. ${angle}, even if one or two story beats feel familiar.`,
    `The central idea is stronger than some of the dialogue, but "${title}" still held my attention. ${angle}.`,
    `This one stayed with me after the credits. The premise is memorable, and ${angle}; I would happily revisit it.`,
    `"${title}" takes a few scenes to find its rhythm, then makes the most of its premise. ${angle}.`,
    `Not every moment lands, but the performances give "${title}" a pulse. ${angle}, and the ending feels thoughtfully set up.`,
    `A quieter, more patient take on a ${genre.toLowerCase()}. "${title}" trusts its premise, and ${angle}.`,
    `The best part for me was how the story uses its premise to reveal character. "${title}" is not flawless, but ${angle}.`,
    `I had fun with this one. "${title}" balances its bigger moments with enough human detail, and ${angle}.`
  ];

  return {
    body: voices[(seed + index * 7) % voices.length].slice(0, 590),
    rating: 2 + (((seed + index * 3) % 5) * 2)
  };
}

async function seedDemoReviews() {
  const connection = await pool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [[dateRow]] = await connection.query('SELECT CURRENT_DATE() AS today');
    const today = String(dateRow.today).slice(0, 10);

    const reviewerEmails = REVIEWERS.map(
      (_, index) => `clypse-demo-reviewer-${String(index + 1).padStart(2, '0')}@example.invalid`
    );
    const placeholders = reviewerEmails.map(() => '?').join(', ');
    const [existingUsers] = await connection.query(
      `SELECT email FROM users WHERE email IN (${placeholders})`,
      reviewerEmails
    );
    const existingEmails = new Set(existingUsers.map((user) => user.email));

    for (let index = 0; index < REVIEWERS.length; index += 1) {
      if (existingEmails.has(reviewerEmails[index])) continue;
      const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      await connection.execute(
        'INSERT IGNORE INTO users (name, email, password) VALUES (?, ?, ?)',
        [REVIEWERS[index], reviewerEmails[index], passwordHash]
      );
    }

    const [reviewerRows] = await connection.query(
      `SELECT id, email FROM users WHERE email IN (${placeholders})`,
      reviewerEmails
    );
    const reviewerIds = new Map(reviewerRows.map((user) => [user.email, Number(user.id)]));
    if (reviewerIds.size !== REVIEWERS.length) {
      throw new Error('Could not resolve every demonstration reviewer account.');
    }

    const [movies] = await connection.query(
      'SELECT id, title, genre, description, release_date FROM movies ORDER BY id'
    );
    const [existingFutureReviews] = await connection.query(
      `SELECT r.id
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN movies m ON m.id = r.movie_id
       WHERE u.email LIKE 'clypse-demo-reviewer-%@example.invalid'
         AND (m.release_date IS NULL OR m.release_date > ?)`,
      [today]
    );
    if (existingFutureReviews.length > 0) {
      throw new Error('Cannot assign valid review dates to demo reviews for movies without a past release date.');
    }

    const insertReviewSql = `
      INSERT IGNORE INTO reviews (user_id, movie_id, rating, body)
      VALUES (?, ?, ?, ?)
    `;
    let inserted = 0;
    let skippedMovies = 0;
    let skippedFutureMovies = 0;

    for (const movie of movies) {
      if (!movie.release_date || String(movie.release_date).slice(0, 10) > today) {
        skippedFutureMovies += 1;
        continue;
      }

      const seed = hashMovieId(movie.id);
      if (seed % 13 === 0) {
        skippedMovies += 1;
        continue;
      }

      const reviewCount = 1 + (seed % 12);
      for (let index = 0; index < reviewCount; index += 1) {
        const reviewerIndex = (seed + index * 13) % REVIEWERS.length;
        const reviewerEmail = reviewerEmails[reviewerIndex];
        const review = makeReview(movie, index, seed);
        const [result] = await connection.execute(insertReviewSql, [
          reviewerIds.get(reviewerEmail),
          movie.id,
          review.rating,
          review.body
        ]);
        inserted += result.affectedRows;
      }
    }

    const [demoReviews] = await connection.query(
      `SELECT r.id, r.user_id, r.movie_id, m.release_date
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN movies m ON m.id = r.movie_id
       WHERE u.email LIKE 'clypse-demo-reviewer-%@example.invalid'
       ORDER BY r.movie_id, r.id`
    );
    let updatedDates = 0;
    for (const review of demoReviews) {
      const timestamp = reviewTimestamp(review.release_date, review.id, today);
      if (!timestamp) {
        throw new Error(`Cannot assign a review date before movie ${review.movie_id} is released.`);
      }
      const [result] = await connection.execute(
        `UPDATE reviews
         SET created_at = ?, updated_at = ?
         WHERE id = ? AND user_id = ? AND movie_id = ?
           AND (created_at <> ? OR updated_at <> ?)`,
        [timestamp, timestamp, review.id, review.user_id, review.movie_id, timestamp, timestamp]
      );
      updatedDates += result.affectedRows;
    }

    await connection.commit();
    transactionStarted = false;

    const [[summary]] = await connection.query(
      `SELECT COUNT(*) AS total,
              COUNT(DISTINCT r.movie_id) AS movies_with_reviews,
              COUNT(DISTINCT DATE(r.created_at)) AS distinct_dates,
              MIN(DATE(r.created_at)) AS first_date,
              MAX(DATE(r.created_at)) AS last_date,
              SUM(DATE(r.created_at) < m.release_date) AS before_release,
              SUM(DATE(r.created_at) > ?) AS after_today
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN movies m ON m.id = r.movie_id
       WHERE u.email LIKE 'clypse-demo-reviewer-%@example.invalid'`,
      [today]
    );
    console.log(JSON.stringify({
      reviewers: REVIEWERS.length,
      movies: movies.length,
      inserted,
      datesUpdated: updatedDates,
      moviesWithSeededReviews: Number(summary.movies_with_reviews),
      totalSeededReviews: Number(summary.total),
      moviesWithoutSeededReviews: skippedMovies + skippedFutureMovies,
      distinctReviewDates: Number(summary.distinct_dates),
      firstReviewDate: summary.first_date,
      lastReviewDate: summary.last_date,
      reviewsBeforeRelease: Number(summary.before_release),
      reviewsAfterToday: Number(summary.after_today)
    }, null, 2));
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

seedDemoReviews()
  .catch((error) => {
    console.error('[seed:reviews] Failed to seed demonstration reviews:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
