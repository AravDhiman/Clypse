/**
 * Small composable validation toolkit.
 *
 * A "rule" is a function (value, allValues) => errorMessage | undefined.
 * A "schema" maps field names to an ordered list of rules; the first failing
 * rule wins, so users only ever see one message per field.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const required = (label = 'This field') => (value) =>
  String(value ?? '').trim() ? undefined : `${label} is required.`;

export const minLength = (min, label = 'This field') => (value) =>
  value && value.length < min ? `${label} must be at least ${min} characters.` : undefined;

export const maxLength = (max, label = 'This field') => (value) =>
  value && value.length > max ? `${label} must be ${max} characters or fewer.` : undefined;

export const isEmail = (value) =>
  value && !EMAIL_RE.test(value) ? 'Enter a valid email address.' : undefined;

// Whole numbers only. Empty values are left to `required`.
export const inRange = (min, max, label = 'This field') => (value) => {
  if (value === '' || value == null) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    return `${label} must be a whole number from ${min} to ${max}.`;
  }
  return undefined;
};

// Cross-field rules receive all current values as the second argument
export const matches = (otherField, message) => (value, all) =>
  value !== all[otherField] ? message : undefined;

export const differsFrom = (otherField, message) => (value, all) =>
  value && value === all[otherField] ? message : undefined;

export function createValidator(schema) {
  return (values) => {
    const errors = {};
    Object.entries(schema).forEach(([field, rules]) => {
      for (const rule of rules) {
        const message = rule(values[field], values);
        if (message) {
          errors[field] = message;
          break;
        }
      }
    });
    return errors;
  };
}
