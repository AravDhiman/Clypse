import { useCallback, useMemo, useState } from 'react';

/**
 * Lightweight controlled-form hook.
 *
 * Validation strategy:
 *  - Errors are DERIVED from the current values on every render (no stale errors,
 *    and cross-field rules like "passwords match" update live).
 *  - An error is only SHOWN once the field has been blurred, or after a submit
 *    attempt, so users aren't scolded while they are still typing.
 *  - Submit is blocked until every rule passes; server errors land in `submitError`.
 *
 * `validate` must be a stable function (define it outside the component),
 * e.g. the result of createValidator(schema).
 */
export function useForm({ initialValues, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const errors = useMemo(() => validate(values), [validate, values]);
  const isValid = Object.keys(errors).length === 0;

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setSubmitError(null);
  }, []);

  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(Object.keys(values).reduce((acc, key) => ({ ...acc, [key]: true }), {}));
    if (!isValid) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(values);
    } catch (err) {
      setSubmitError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = useCallback(
    (nextValues = initialValues) => {
      setValues(nextValues);
      setTouched({});
      setSubmitError(null);
    },
    [initialValues]
  );

  // Spread onto <TextField {...getFieldProps('email')} />
  const getFieldProps = (name) => ({
    name,
    value: values[name],
    onChange: handleChange,
    onBlur: handleBlur,
    error: touched[name] ? errors[name] : undefined
  });

  return { values, errors, isValid, submitting, submitError, handleSubmit, getFieldProps, reset };
}
