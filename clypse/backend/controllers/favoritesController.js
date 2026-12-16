const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

// GET /api/favorites
const getFavorites = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT m.*, f.created_at AS favorited_at
     FROM favorites f
     JOIN movies m ON m.id = f.movie_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, favorites: rows });
});

// POST /api/favorites/:movieId
const addFavorite = asyncHandler(async (req, res) => {
  const { movieId } = req.params;

  const [movieRows] = await pool.query('SELECT id FROM movies WHERE id = ?', [movieId]);
  if (movieRows.length === 0) throw new ApiError(404, 'Movie not found.');

  try {
    await pool.query(
      'INSERT INTO favorites (user_id, movie_id) VALUES (?, ?)',
      [req.user.id, movieId]
    );
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      throw new ApiError(409, 'This movie is already in your favorites.');
    }
    throw err;
  }

  res.status(201).json({ success: true, message: 'Added to favorites.' });
});

// DELETE /api/favorites/:movieId
const removeFavorite = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const [result] = await pool.query(
    'DELETE FROM favorites WHERE user_id = ? AND movie_id = ?',
    [req.user.id, movieId]
  );

  if (result.affectedRows === 0) {
    throw new ApiError(404, 'This movie was not in your favorites.');
  }

  res.json({ success: true, message: 'Removed from favorites.' });
});

// GET /api/favorites/check/:movieId
const checkFavorite = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const [rows] = await pool.query(
    'SELECT id FROM favorites WHERE user_id = ? AND movie_id = ?',
    [req.user.id, movieId]
  );
  res.json({ success: true, isFavorite: rows.length > 0 });
});

module.exports = { getFavorites, addFavorite, removeFavorite, checkFavorite };
