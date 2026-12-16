const express = require('express');
const router = express.Router();
const {
  getAllMovies,
  searchMovies,
  getByGenre,
  getGenres,
  getMovieById
} = require('../controllers/moviesController');
const { getMovieInsights } = require('../controllers/insightsController');

// NOTE: specific routes must be declared before the '/:id' catch-all
router.get('/search', searchMovies);
router.get('/genres', getGenres);
router.get('/genre/:genre', getByGenre);
router.get('/:id/insights', getMovieInsights);
router.get('/:id', getMovieById);
router.get('/', getAllMovies);

module.exports = router;
