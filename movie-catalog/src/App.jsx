import { useEffect, useMemo, useState } from "react";
import { sampleList, sampleMovie, sampleSearch } from "../sample-catalog.js";

const LISTS = [
  { id: "popular", label: "Popular" },
  { id: "top_rated", label: "Top rated" },
  { id: "now_playing", label: "Now playing" },
];

function posterUrl(path) {
  return path ? `https://image.tmdb.org/t/p/w342${path}` : "";
}

function yearOf(date) {
  return date ? date.slice(0, 4) : "";
}

function ratingOf(value) {
  return Number(value || 0).toFixed(1);
}

function localCatalog(path) {
  if (path.startsWith("/api/catalog?")) {
    const list = new URL(path, "http://catalog.local").searchParams.get("list") || "popular";
    return { source: "sample", results: sampleList(list) };
  }
  if (path.startsWith("/api/search?")) {
    const query = new URL(path, "http://catalog.local").searchParams.get("q") || "";
    return { source: "sample", results: sampleSearch(query) };
  }
  if (path.startsWith("/api/movie/")) {
    const movie = sampleMovie(Number(path.slice("/api/movie/".length)));
    return movie ? { source: "sample", movie } : null;
  }
  return null;
}

async function getJson(path) {
  let response;
  try {
    response = await fetch(path);
  } catch (error) {
    const local = localCatalog(path);
    if (local) return local;
    throw error;
  }
  let data;
  try {
    data = await response.json();
  } catch (error) {
    const local = localCatalog(path);
    if (local) return local;
    throw new Error("Request failed");
  }
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

function Poster({ path, title }) {
  const [failed, setFailed] = useState(false);
  if (!path || failed) {
    return <div className="poster-fallback">{title}</div>;
  }
  return (
    <img
      src={posterUrl(path)}
      alt=""
      onError={() => setFailed(true)}
    />
  );
}

function MovieCard({ movie, onOpen }) {
  return (
    <button className="card" type="button" onClick={() => onOpen(movie.id)}>
      <Poster path={movie.poster_path} title={movie.title} />
      <span className="card-title">{movie.title}</span>
      <span className="card-meta">
        {yearOf(movie.release_date)} · {ratingOf(movie.vote_average)}
      </span>
    </button>
  );
}

export default function App() {
  const [list, setList] = useState("popular");
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [movies, setMovies] = useState([]);
  const [source, setSource] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function catalogState(next) {
    return {
      list: next.list ?? list,
      submitted: next.submitted ?? submitted,
      selectedId: next.selectedId === undefined ? selectedId : next.selectedId,
    };
  }

  function pushCatalogState(next) {
    const state = catalogState(next);
    window.history.pushState(state, "");
    setList(state.list);
    setSubmitted(state.submitted);
    setQuery(state.submitted);
    setSelectedId(state.selectedId);
  }

  useEffect(() => {
    const initial = { list: "popular", submitted: "", selectedId: null };
    window.history.replaceState(initial, "");
    function onPopState(event) {
      const state = event.state || initial;
      setList(state.list || "popular");
      setSubmitted(state.submitted || "");
      setQuery(state.submitted || "");
      setSelectedId(state.selectedId || null);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      setMovies([]);
      try {
        const path = submitted
          ? `/api/search?q=${encodeURIComponent(submitted)}`
          : `/api/catalog?list=${encodeURIComponent(list)}`;
        const data = await getJson(path);
        if (!cancelled) {
          setMovies(data.results || []);
          setSource(data.source || "");
        }
      } catch (err) {
        if (!cancelled) {
          setMovies([]);
          setError(err.message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [list, submitted]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    async function loadDetail() {
      setError("");
      setDetail(null);
      try {
        const data = await getJson(`/api/movie/${selectedId}`);
        if (!cancelled) setDetail(data.movie);
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          window.history.back();
        }
      }
    }
    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const heading = useMemo(() => {
    if (submitted) return `Results for "${submitted}"`;
    return LISTS.find((item) => item.id === list)?.label || "Movies";
  }, [list, submitted]);

  return (
    <div className="page">
      <header className="top">
        <div>
          <p className="eyebrow">Browse only</p>
          <h1>Movie Catalog</h1>
        </div>
        <form
          className="search"
          onSubmit={(event) => {
            event.preventDefault();
            pushCatalogState({ submitted: query.trim(), selectedId: null });
          }}
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles"
            aria-label="Search titles"
          />
          <button type="submit">Search</button>
        </form>
      </header>

      {source === "sample" ? (
        <p className="banner">Showing sample titles until a TMDB key is added.</p>
      ) : null}

      <nav className="lists">
        {LISTS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={!submitted && list === item.id ? "active" : ""}
            onClick={() => {
              pushCatalogState({ list: item.id, submitted: "", selectedId: null });
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {error ? <p className="error">{error}</p> : null}

      {selectedId && detail ? (
        <section className="detail">
          <button className="back" type="button" onClick={() => window.history.back()}>
            Back to catalog
          </button>
          <div className="detail-grid">
            <Poster path={detail.poster_path} title={detail.title} />
            <div>
              <h2>{detail.title}</h2>
              <p className="detail-meta">
                {yearOf(detail.release_date)}
                {detail.runtime ? ` · ${detail.runtime} min` : ""}
                {` · ${ratingOf(detail.vote_average)}`}
              </p>
              {detail.genres?.length ? <p>{detail.genres.join(", ")}</p> : null}
              <p className="overview">{detail.overview}</p>
              {detail.cast?.length ? <p>Cast: {detail.cast.join(", ")}</p> : null}
              {detail.trailer_youtube_key ? (
                <p>
                  <a
                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(detail.trailer_youtube_key)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Official trailer
                  </a>
                </p>
              ) : null}
            </div>
          </div>
        </section>
      ) : (
        <section>
          <h2>{heading}</h2>
          {loading ? <p>Loading titles…</p> : null}
          {selectedId && !detail ? <p>Loading details…</p> : null}
          {!loading && !error && movies.length === 0 ? <p>No titles found.</p> : null}
          <div className="grid">
            {movies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onOpen={(id) => pushCatalogState({ selectedId: id })}
              />
            ))}
          </div>
        </section>
      )}

      <footer>
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </footer>
    </div>
  );
}
