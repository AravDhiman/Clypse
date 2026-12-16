const express = require('express');
const router = express.Router();
const {
  getRandomMovie,
  getAllMovies,
  searchMovies,
  getByGenre,
  getGenres,
  getMovieById
} = require('../controllers/moviesController');

// NOTE: specific routes must be declared before the '/:id' catch-all
router.get('/search', searchMovies);
router.get('/random', getRandomMovie);
router.get('/genres', getGenres);
router.get('/genre/:genre', getByGenre);
router.get('/:id', getMovieById);
router.get('/', getAllMovies);

module.exports = router;
