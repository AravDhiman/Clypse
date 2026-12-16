const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

// GET /api/watchlist
const getWatchlist = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT m.*, w.created_at AS added_at
     FROM watchlist w
     JOIN movies m ON m.id = w.movie_id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, watchlist: rows });
});

// POST /api/watchlist/:movieId
const addToWatchlist = asyncHandler(async (req, res) => {
  const { movieId } = req.params;

  const [movieRows] = await pool.query('SELECT id FROM movies WHERE id = ?', [movieId]);
  if (movieRows.length === 0) throw new ApiError(404, 'Movie not found.');

  try {
    await pool.query(
      'INSERT INTO watchlist (user_id, movie_id) VALUES (?, ?)',
      [req.user.id, movieId]
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'This movie is already in your watchlist.');
    }
    throw err;
  }

  res.status(201).json({ success: true, message: 'Added to watchlist.' });
});

// DELETE /api/watchlist/:movieId
const removeFromWatchlist = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const [result] = await pool.query(
    'DELETE FROM watchlist WHERE user_id = ? AND movie_id = ?',
    [req.user.id, movieId]
  );

  if (result.affectedRows === 0) {
    throw new ApiError(404, 'This movie was not in your watchlist.');
  }

  res.json({ success: true, message: 'Removed from watchlist.' });
});

// GET /api/watchlist/check/:movieId
const checkWatchlist = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const [rows] = await pool.query(
    'SELECT id FROM watchlist WHERE user_id = ? AND movie_id = ?',
    [req.user.id, movieId]
  );
  res.json({ success: true, isInWatchlist: rows.length > 0 });
});

module.exports = { getWatchlist, addToWatchlist, removeFromWatchlist, checkWatchlist };
