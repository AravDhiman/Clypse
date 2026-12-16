export default function ErrorMessage({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div className="state-panel state-panel--error">
      <h3>{title}</h3>
      <p>{message || 'Please try again in a moment.'}</p>
      {onRetry && (
        <button className="btn btn--ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
