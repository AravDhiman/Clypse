const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const TMDB_BASE = 'https://api.themoviedb.org/3';
const WIKI_SUMMARY_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary';

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 5000) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs)
  });

  if (response.status === 404) return { notFound: true, data: null };
  if (!response.ok) {
    throw new Error(`Upstream API returned ${response.status}`);
  }
  return { notFound: false, data: await response.json() };
}

async function fetchTmdbInsight(title, year, apiKey) {
  const qs = new URLSearchParams({
    api_key: apiKey,
    query: title,
    ...(year ? { year: String(year) } : {})
  });

  const searchRes = await fetchJsonWithTimeout(`${TMDB_BASE}/search/movie?${qs.toString()}`);
  const match = searchRes.data?.results?.[0];
  if (!match) return null;

  const detailQs = new URLSearchParams({
    api_key: apiKey,
    append_to_response: 'videos'
  });
  const detailRes = await fetchJsonWithTimeout(`${TMDB_BASE}/movie/${match.id}?${detailQs.toString()}`);
  const details = detailRes.data || match;
  const trailer = (details.videos?.results || []).find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  );

  return {
    source: 'tmdb',
    sourceLabel: 'TMDB Live Metadata',
    title: details.title || title,
    tagline: details.tagline || null,
    summary: details.overview || null,
    voteAverage: details.vote_average ? Number(details.vote_average.toFixed(1)) : null,
    voteCount: details.vote_count || null,
    budget: details.budget || null,
    revenue: details.revenue || null,
    externalUrl: `https://www.themoviedb.org/movie/${match.id}`,
    trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : null
  };
}

async function fetchWikipediaInsight(title, year) {
  const candidates = [
    year ? `${title} (${year} film)` : null,
    `${title} (film)`,
    title
  ].filter(Boolean);

  for (const candidate of candidates) {
    const slug = encodeURIComponent(candidate.replace(/\s+/g, '_'));
    const res = await fetchJsonWithTimeout(`${WIKI_SUMMARY_BASE}/${slug}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'ClypseMovieApp/1.0' }
    });
    if (res.notFound || !res.data || res.data.type === 'disambiguation') continue;

    return {
      source: 'wikipedia',
      sourceLabel: 'Wikipedia Film Reference',
      title: res.data.title || title,
      tagline: res.data.description || null,
      summary: res.data.extract || null,
      voteAverage: null,
      voteCount: null,
      externalUrl: res.data.content_urls?.desktop?.page || null,
      trailerUrl: null
    };
  }

  return null;
}

// GET /api/movies/:id/insights
// Integrates with a third-party REST API (TMDB when TMDB_API_KEY is set, otherwise Wikipedia REST API)
const getMovieInsights = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const [rows] = await pool.query('SELECT id, title, release_date FROM movies WHERE id = ?', [id]);

  if (rows.length === 0) {
    throw new ApiError(404, 'Movie not found.');
  }

  const movie = rows[0];
  const year = movie.release_date ? new Date(movie.release_date).getFullYear() : null;
  const tmdbKey = (process.env.TMDB_API_KEY || '').trim();

  try {
    const insight = tmdbKey
      ? await fetchTmdbInsight(movie.title, year, tmdbKey)
      : await fetchWikipediaInsight(movie.title, year);

    res.json({
      success: true,
      source: tmdbKey ? 'tmdb' : 'wikipedia',
      insight
    });
  } catch (err) {
    throw new ApiError(502, 'Unable to reach external film insights right now. Please try again.');
  }
});

module.exports = { getMovieInsights };
