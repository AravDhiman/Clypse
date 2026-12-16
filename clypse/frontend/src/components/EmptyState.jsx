export default function EmptyState({ icon = '◎', title, message, action }) {
  return (
    <div className="state-panel state-panel--empty">
      <div className="state-panel__icon" aria-hidden="true">{icon}</div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}
