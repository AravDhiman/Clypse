const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

let tableReadyPromise = null;

function ensureReviewsTable() {
  if (!tableReadyPromise) {
    tableReadyPromise = pool.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        movie_id INT NOT NULL,
        rating TINYINT NOT NULL,
        body VARCHAR(1000) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_reviews_movie FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
        CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 10),
        UNIQUE KEY uq_reviews_user_movie (user_id, movie_id),
        INDEX idx_reviews_movie (movie_id)
      ) ENGINE=InnoDB
    `).catch((err) => {
      tableReadyPromise = null;
      throw err;
    });
  }
  return tableReadyPromise;
}

function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isInteger(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// Shared by create and update so the API never trusts the form alone.
function parseReviewInput(body) {
  const rating = Number(body?.rating);
  const text = String(body?.body ?? '').trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    throw new ApiError(400, 'Rating must be a whole number from 1 to 10.');
  }
  if (text.length < 10) {
    throw new ApiError(400, 'Review must be at least 10 characters.');
  }
  if (text.length > 600) {
    throw new ApiError(400, 'Review must be 600 characters or fewer.');
  }

  return { rating, body: text };
}

async function assertMovie(movieId) {
  const [rows] = await pool.query('SELECT id FROM movies WHERE id = ?', [movieId]);
  if (rows.length === 0) throw new ApiError(404, 'Movie not found.');
}

// GET /api/reviews/movie/:movieId?page=&limit=
const listReviews = asyncHandler(async (req, res) => {
  await ensureReviewsTable();
  const { movieId } = req.params;
  await assertMovie(movieId);

  const page = clampInt(req.query.page, 1, 1000, 1);
  const limit = clampInt(req.query.limit, 1, 20, 5);
  const offset = (page - 1) * limit;

  const [summaryRows] = await pool.query(
    'SELECT COUNT(*) AS total, ROUND(AVG(rating), 1) AS average FROM reviews WHERE movie_id = ?',
    [movieId]
  );

  const [rows] = await pool.query(
    `SELECT r.id, r.user_id, r.rating, r.body, r.created_at, r.updated_at, u.name AS author,
            (u.email LIKE 'clypse-demo-reviewer-%@example.invalid') AS is_demo
     FROM reviews r
     JOIN users u ON u.id = r.user_id
     WHERE r.movie_id = ?
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ? OFFSET ?`,
    [movieId, limit, offset]
  );

  let mine = null;
  if (req.user?.id) {
    const [own] = await pool.query(
      `SELECT r.id, r.user_id, r.rating, r.body, r.created_at, r.updated_at, u.name AS author
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       WHERE r.movie_id = ? AND r.user_id = ?`,
      [movieId, req.user.id]
    );
    mine = own[0] || null;
  }

  const total = Number(summaryRows[0].total) || 0;
  const average = summaryRows[0].average == null ? null : Number(summaryRows[0].average);

  res.json({
    success: true,
    reviews: rows.map((row) => ({ ...row, is_demo: Boolean(Number(row.is_demo)) })),
    mine,
    summary: { count: total, average },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit))
    }
  });
});

// POST /api/reviews/movie/:movieId
const createReview = asyncHandler(async (req, res) => {
  await ensureReviewsTable();
  const { movieId } = req.params;
  await assertMovie(movieId);
  const { rating, body } = parseReviewInput(req.body);

  try {
    const [result] = await pool.query(
      'INSERT INTO reviews (user_id, movie_id, rating, body) VALUES (?, ?, ?, ?)',
      [req.user.id, movieId, rating, body]
    );
    res.status(201).json({
      success: true,
      message: 'Review posted.',
      review: { id: result.insertId, rating, body }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'You already reviewed this movie. Edit your existing review instead.');
    }
    throw err;
  }
});

async function loadOwnedReview(id, userId) {
  const [rows] = await pool.query('SELECT id, user_id FROM reviews WHERE id = ?', [id]);
  if (rows.length === 0) throw new ApiError(404, 'Review not found.');
  if (Number(rows[0].user_id) !== Number(userId)) {
    throw new ApiError(403, 'You can only change your own review.');
  }
  return rows[0];
}

// PUT /api/reviews/:id
const updateReview = asyncHandler(async (req, res) => {
  await ensureReviewsTable();
  const { rating, body } = parseReviewInput(req.body);
  await loadOwnedReview(req.params.id, req.user.id);
  await pool.query('UPDATE reviews SET rating = ?, body = ? WHERE id = ?', [rating, body, req.params.id]);
  res.json({
    success: true,
    message: 'Review updated.',
    review: { id: Number(req.params.id), rating, body }
  });
});

// DELETE /api/reviews/:id
const deleteReview = asyncHandler(async (req, res) => {
  await ensureReviewsTable();
  await loadOwnedReview(req.params.id, req.user.id);
  await pool.query('DELETE FROM reviews WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Review deleted.' });
});

// GET /api/reviews/mine
const getMyReviews = asyncHandler(async (req, res) => {
  await ensureReviewsTable();
  const [rows] = await pool.query(
    `SELECT r.id, r.movie_id, r.rating, r.body, r.created_at, r.updated_at,
            m.title AS movie_title, m.poster_url, m.release_date, m.genre
     FROM reviews r
     JOIN movies m ON m.id = r.movie_id
     WHERE r.user_id = ?
     ORDER BY r.updated_at DESC, r.id DESC`,
    [req.user.id]
  );

  const reviews = rows.map((row) => ({
    ...row,
    rating: Number(row.rating)
  }));
  const count = reviews.length;
  const average = count
    ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
    : null;

  res.json({
    success: true,
    reviews,
    summary: { count, average }
  });
});

module.exports = { listReviews, createReview, updateReview, deleteReview, getMyReviews };
