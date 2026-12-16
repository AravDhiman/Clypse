import {
  createValidator,
  differsFrom,
  inRange,
  isEmail,
  matches,
  maxLength,
  minLength,
  required
} from '../utils/validators.js';
import { validateReview } from '../utils/reviewForm.js';

describe('validators', () => {
  test('required rejects blank or whitespace-only values', () => {
    const check = required('Email');
    expect(check('')).toBe('Email is required.');
    expect(check('   ')).toBe('Email is required.');
    expect(check('a@b.com')).toBeUndefined();
  });

  test('minLength and maxLength enforce string boundaries', () => {
    expect(minLength(6, 'Password')('123')).toBe('Password must be at least 6 characters.');
    expect(minLength(6, 'Password')('123456')).toBeUndefined();
    expect(maxLength(5, 'Code')('123456')).toBe('Code must be 5 characters or fewer.');
    expect(maxLength(5, 'Code')('12345')).toBeUndefined();
  });

  test('isEmail validates standard email addresses', () => {
    expect(isEmail('not-an-email')).toBe('Enter a valid email address.');
    expect(isEmail('cinephile@clypse.app')).toBeUndefined();
  });

  test('inRange validates whole integers inside bounds', () => {
    const check = inRange(1, 10, 'Rating');
    expect(check('')).toBeUndefined();
    expect(check('0')).toBe('Rating must be a whole number from 1 to 10.');
    expect(check('11')).toBe('Rating must be a whole number from 1 to 10.');
    expect(check('8.5')).toBe('Rating must be a whole number from 1 to 10.');
    expect(check('9')).toBeUndefined();
  });

  test('matches and differsFrom compare against sibling fields', () => {
    expect(matches('password', 'Passwords do not match.')('abc', { password: 'xyz' })).toBe(
      'Passwords do not match.'
    );
    expect(matches('password', 'Passwords do not match.')('xyz', { password: 'xyz' })).toBeUndefined();
    expect(differsFrom('current', 'Must be different.')('same', { current: 'same' })).toBe(
      'Must be different.'
    );
    expect(differsFrom('current', 'Must be different.')('new', { current: 'same' })).toBeUndefined();
  });

  test('createValidator stops at the first failing rule per field', () => {
    const validate = createValidator({
      email: [required('Email'), isEmail]
    });
    expect(validate({ email: '' })).toEqual({ email: 'Email is required.' });
    expect(validate({ email: 'bad' })).toEqual({ email: 'Enter a valid email address.' });
    expect(validate({ email: 'ok@clypse.io' })).toEqual({});
  });

  test('validateReview checks rating range and review length', () => {
    expect(validateReview({ rating: '', body: 'short' })).toEqual({
      rating: 'Rating is required.',
      body: 'Review must be at least 10 characters.'
    });
    expect(validateReview({ rating: '9', body: 'A gripping neo-noir with unforgettable sound design.' })).toEqual({});
  });
});
