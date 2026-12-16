import { createValidator, inRange, maxLength, minLength, required } from './validators.js';

// Same limits the API enforces. The server still checks them; this only
// gives the form instant feedback before a request is sent.
export const EMPTY_REVIEW = { rating: '', body: '' };

export const validateReview = createValidator({
  rating: [required('Rating'), inRange(1, 10, 'Rating')],
  body: [required('Review'), minLength(10, 'Review'), maxLength(600, 'Review')]
});
