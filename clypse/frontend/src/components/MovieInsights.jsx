import { useFetch } from '../hooks/useFetch.js';
import { moviesApi } from '../services/api.js';
import LoadingSpinner from './LoadingSpinner.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import EmptyState from './EmptyState.jsx';

export default function MovieInsights({ movieId }) {
  const { data, loading, error, refetch } = useFetch(
    (signal) => moviesApi.getInsights(movieId, { signal }),
    [movieId]
  );

  if (loading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorMessage
        title="External insights unavailable"
        message={error.message}
        onRetry={refetch}
      />
    );
  }

  const insight = data?.insight;
  if (!insight) {
    return (
      <EmptyState
        icon="ⓘ"
        title="No external notes found"
        message="We couldn't find additional reference data for this title right now."
      />
    );
  }

  return (
    <article className="insights-card">
      <div className="insights-card__header">
        <span className="insights-card__badge">{insight.sourceLabel}</span>
        {insight.voteAverage ? (
          <span className="insights-card__score">External score: {insight.voteAverage} / 10</span>
        ) : null}
      </div>

      {insight.tagline && <p className="insights-card__tagline">{insight.tagline}</p>}
      {insight.summary && <p className="insights-card__summary">{insight.summary}</p>}

      <div className="insights-card__links">
        {insight.externalUrl && (
          <a
            href={insight.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--outline btn--sm"
          >
            Read full reference ↗
          </a>
        )}
        {insight.trailerUrl && (
          <a
            href={insight.trailerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--sm"
          >
            Watch trailer ↗
          </a>
        )}
      </div>
    </article>
  );
}
