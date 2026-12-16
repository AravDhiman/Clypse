import { useId } from 'react';
import { useForm } from '../../hooks/useForm.js';
import { validateReview } from '../../utils/reviewForm.js';
import TextField from './TextField.jsx';
import FormError from './FormError.jsx';

const RATING_OPTIONS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

/**
 * Shared controlled review composer used on MovieDetails and Account review management.
 */
export default function ReviewForm({ initialValues, submitLabel, onSubmit, onCancel }) {
  const selectId = useId();
  const form = useForm({
    initialValues,
    validate: validateReview,
    onSubmit
  });
  const ratingProps = form.getFieldProps('rating');

  return (
    <form className="review-form" onSubmit={form.handleSubmit} noValidate>
      <FormError message={form.submitError} />

      <div className={`field ${ratingProps.error ? 'field--error' : ''}`}>
        <label className="field__label" htmlFor={selectId}>Your rating (1–10)</label>
        <select
          id={selectId}
          className="select review-form__select"
          aria-invalid={ratingProps.error ? 'true' : 'false'}
          {...ratingProps}
        >
          <option value="">Select a rating…</option>
          {RATING_OPTIONS.map((score) => (
            <option key={score} value={score}>
              {score} / 10
            </option>
          ))}
        </select>
        {ratingProps.error && (
          <p className="field__error" role="alert">{ratingProps.error}</p>
        )}
      </div>

      <TextField
        label="Your review"
        multiline
        rows={4}
        placeholder="Share what stood out — performances, pacing, cinematography…"
        hint="10 to 600 characters."
        {...form.getFieldProps('body')}
      />

      <div className="review-form__actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn--primary btn--sm" disabled={form.submitting}>
          {form.submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
