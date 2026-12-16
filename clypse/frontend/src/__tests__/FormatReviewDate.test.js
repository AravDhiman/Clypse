import { formatReviewDate } from '../utils/formatReviewDate.js';

test('formats stored SQL and ISO review dates consistently', () => {
  expect(formatReviewDate('2026-03-04 18:30:00')).toBe('Mar 4, 2026');
  expect(formatReviewDate('2026-03-04T18:30:00.000Z')).toBe('Mar 4, 2026');
});

test('reports malformed review dates explicitly', () => {
  expect(formatReviewDate('not-a-date')).toBe('Date unavailable');
});
