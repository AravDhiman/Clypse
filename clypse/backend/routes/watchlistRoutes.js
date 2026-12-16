const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  checkWatchlist
} = require('../controllers/watchlistController');

router.use(requireAuth);

router.get('/', getWatchlist);
router.get('/check/:movieId', checkWatchlist);
router.post('/:movieId', addToWatchlist);
router.delete('/:movieId', removeFromWatchlist);

module.exports = router;
