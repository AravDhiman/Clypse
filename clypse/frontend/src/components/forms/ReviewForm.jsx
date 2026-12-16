import { useId } from 'react';
import { useForm } from '../../hooks/useForm.js';
import { validateReview } from '../../utils/reviewForm.js';
import RatingSelect from './RatingSelect.jsx';
import TextField from './TextField.jsx';
import FormError from './FormError.jsx';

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
  const labelId = `${selectId}-label`;

  const handleRatingChange = (value) => {
    ratingProps.onChange({ target: { name: ratingProps.name, value } });
  };
  const handleRatingBlur = () => {
    ratingProps.onBlur({ target: { name: ratingProps.name } });
  };

  return (
    <form className="review-form" onSubmit={form.handleSubmit} noValidate>
      <FormError message={form.submitError} />

      <div className={`field ${ratingProps.error ? 'field--error' : ''}`}>
        <label className="field__label" id={labelId} htmlFor={selectId}>Your rating (1–10)</label>
        <RatingSelect
          id={selectId}
          labelId={labelId}
          value={ratingProps.value}
          invalid={Boolean(ratingProps.error)}
          onChange={handleRatingChange}
          onBlur={handleRatingBlur}
        />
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
