const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
  getFavorites,
  addFavorite,
  removeFavorite,
  checkFavorite
} = require('../controllers/favoritesController');

router.use(requireAuth);

router.get('/', getFavorites);
router.get('/check/:movieId', checkFavorite);
router.post('/:movieId', addFavorite);
router.delete('/:movieId', removeFavorite);

module.exports = router;
