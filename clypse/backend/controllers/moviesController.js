const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const SORT_COLUMNS = {
  popularity: 'popularity',
  rating: 'rating',
  newest: 'release_date',
  title: 'title'
};

// GET /api/movies
// Supports: genre, sort, order, page, limit, trending, featured
const getAllMovies = asyncHandler(async (req, res) => {
  const {
    genre,
    sort = 'popularity',
    order = 'desc',
    page = 1,
    limit = 20,
    trending,
    featured
  } = req.query;

  const where = [];
  const params = [];

  if (genre) {
    where.push('genre LIKE ?');
    params.push(`%${genre}%`);
  }
  if (trending === '1' || trending === 'true') {
    where.push('is_trending = 1');
  }
  if (featured === '1' || featured === 'true') {
    where.push('is_featured = 1');
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sortColumn = SORT_COLUMNS[sort] || 'popularity';
  const sortOrder = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const [rows] = await pool.query(
    `SELECT * FROM movies ${whereClause} ORDER BY ${sortColumn} ${sortOrder} LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) as total FROM movies ${whereClause}`,
    params
  );

  res.json({
    success: true,
    movies: rows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: countRows[0].total,
      totalPages: Math.ceil(countRows[0].total / safeLimit)
    }
  });
});

// GET /api/movies/search?q=...
const searchMovies = asyncHandler(async (req, res) => {
  const { q = '', page = 1, limit = 20 } = req.query;
  const query = q.trim();

  if (!query) {
    return res.json({ success: true, movies: [], count: 0, query: '' });
  }

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  // Fulltext search first; fall back to LIKE for short/partial queries
  let rows;
  try {
    [rows] = await pool.query(
      `SELECT *, MATCH(title, description, director, \`cast\`) AGAINST (? IN NATURAL LANGUAGE MODE) AS relevance
       FROM movies
       WHERE MATCH(title, description, director, \`cast\`) AGAINST (? IN NATURAL LANGUAGE MODE)
          OR title LIKE ?
       ORDER BY relevance DESC, popularity DESC
       LIMIT ? OFFSET ?`,
      [query, query, `%${query}%`, safeLimit, offset]
    );
  } catch (err) {
    [rows] = await pool.query(
      `SELECT * FROM movies WHERE title LIKE ? ORDER BY popularity DESC LIMIT ? OFFSET ?`,
      [`%${query}%`, safeLimit, offset]
    );
  }

  res.json({ success: true, movies: rows, count: rows.length, query });
});

// GET /api/movies/genre/:genre
const getByGenre = asyncHandler(async (req, res) => {
  const { genre } = req.params;
  const [rows] = await pool.query(
    'SELECT * FROM movies WHERE genre LIKE ? ORDER BY popularity DESC',
    [`%${genre}%`]
  );
  res.json({ success: true, movies: rows, genre });
});

// GET /api/movies/genres — list of all distinct genres, for filter UI
const getGenres = asyncHandler(async (req, res) => {
  const [rows] = await pool.query('SELECT genre FROM movies');
  const set = new Set();
  rows.forEach((r) => {
    (r.genre || '').split(',').forEach((g) => {
      const trimmed = g.trim();
      if (trimmed) set.add(trimmed);
    });
  });
  res.json({ success: true, genres: Array.from(set).sort() });
});

// GET /api/movies/:id
const getMovieById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [rows] = await pool.query('SELECT * FROM movies WHERE id = ?', [id]);

  if (rows.length === 0) {
    throw new ApiError(404, 'Movie not found.');
  }

  const movie = rows[0];
  const primaryGenre = (movie.genre || '').split(',')[0]?.trim();

  let related = [];
  if (primaryGenre) {
    const [relatedRows] = await pool.query(
      'SELECT * FROM movies WHERE genre LIKE ? AND id != ? ORDER BY rating DESC LIMIT 8',
      [`%${primaryGenre}%`, id]
    );
    related = relatedRows;
  }

  res.json({ success: true, movie, related });
});

module.exports = { getAllMovies, searchMovies, getByGenre, getGenres, getMovieById };
