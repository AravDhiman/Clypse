const express = require('express');
const router = express.Router();
const { requireAuth, optionalAuth } = require('../middleware/auth');
const {
  listReviews,
  createReview,
  updateReview,
  deleteReview,
  getMyReviews
} = require('../controllers/reviewsController');

router.get('/mine', requireAuth, getMyReviews);
router.get('/movie/:movieId', optionalAuth, listReviews);
router.post('/movie/:movieId', requireAuth, createReview);
router.put('/:id', requireAuth, updateReview);
router.delete('/:id', requireAuth, deleteReview);

module.exports = router;
