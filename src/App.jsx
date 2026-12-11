
import { useEffect, useState } from "react";
import "./App.css";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/";

const fallbackMovies = [
  {
    id: 1,
    title: "Dune: Part Two",
    overview: "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.",
    poster_path: "/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    vote_average: 8.2,
    release_date: "2024-02-27",
    genre_ids: [878, 12, 28]
  },
  {
    id: 2,
    title: "Interstellar",
    overview: "A team of explorers travels beyond this galaxy to discover whether mankind has a future among the stars.",
    poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
    backdrop_path: "/pbrkL804c8yAv3zBZR4QPEafpAR.jpg",
    vote_average: 8.7,
    release_date: "2014-11-05",
    genre_ids: [12, 18, 878]
  },
  {
    id: 3,
    title: "The Batman",
    overview: "Batman ventures into Gotham City's underworld when a sadistic killer leaves behind a trail of cryptic clues.",
    poster_path: "/74xTEgt7R36Fpooo50r9T25onhq.jpg",
    backdrop_path: "/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg",
    vote_average: 7.7,
    release_date: "2022-03-01",
    genre_ids: [80, 9648, 53]
  },
  {
    id: 4,
    title: "Oppenheimer",
    overview: "The story of J. Robert Oppenheimer and his role in the development of the atomic bomb.",
    poster_path: "/ptpr0kGAckfQkJeJIt8st5dglvd.jpg",
    backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
    vote_average: 8.1,
    release_date: "2023-07-19",
    genre_ids: [18, 36]
  },
  {
    id: 5,
    title: "Spider-Man: Across the Spider-Verse",
    overview: "Miles Morales catapults across the multiverse, where he encounters a team of Spider-People.",
    poster_path: "/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
    backdrop_path: "/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg",
    vote_average: 8.4,
    release_date: "2023-05-31",
    genre_ids: [16, 28, 12]
  },
  {
    id: 6,
    title: "Top Gun: Maverick",
    overview: "After thirty years, Maverick is still pushing the envelope as a top naval aviator.",
    poster_path: "/62HCnUTziyWcpDaBO2i1DX17ljH.jpg",
    backdrop_path: "/AaV1YIdWKnjAIAOe8UUKBFm327v.jpg",
    vote_average: 8.2,
    release_date: "2022-05-24",
    genre_ids: [28, 18]
  }
];

const genres = [
  { id: "all", name: "All" },
  { id: 28, name: "Action" },
  { id: 12, name: "Adventure" },
  { id: 18, name: "Drama" },
  { id: 35, name: "Comedy" },
  { id: 878, name: "Sci-Fi" },
  { id: 27, name: "Horror" }
];

function App() {
  const [movies, setMovies] = useState(fallbackMovies);
  const [search, setSearch] = useState("");
  const [activeGenre, setActiveGenre] = useState("all");
  const [activePage, setActivePage] = useState("Home");
  const [watchlist, setWatchlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cinescope-watchlist") || "[]");
    } catch {
      return [];
    }
  });

  const [selectedMovie, setSelectedMovie] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const featuredMovie = movies[0] || fallbackMovies[0];

  useEffect(() => {
    localStorage.setItem("cinescope-watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    if (!API_KEY) {
      setApiError("Add your TMDB API key in the .env file to load live movies.");
      return;
    }

    fetchMovies(`${BASE_URL}/trending/movie/week`);
  }, []);

  async function fetchMovies(endpoint) {
    if (!API_KEY) {
      setApiError("Add your TMDB API key in the .env file to load live movies.");
      return;
    }

    setLoading(true);
    setApiError("");

    try {
      const separator = endpoint.includes("?") ? "&" : "?";

      const response = await fetch(
        `${endpoint}${separator}api_key=${API_KEY}&language=en-US&page=1`
      );

      if (!response.ok) {
        throw new Error(
          response.status === 401
            ? "Invalid or inactive TMDB API key."
            : response.status === 429
            ? "Too many requests. Please try again later."
            : "Unable to load movies. Please try again."
        );
      }

      const data = await response.json();
      setMovies(data.results || []);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();

    const query = search.trim();

    if (!query) {
      showHome();
      return;
    }

    setActivePage("Search");
    setActiveGenre("all");

    if (!API_KEY) {
      setApiError("Add your TMDB API key to search live movies.");
      return;
    }

    await fetchMovies(
      `${BASE_URL}/search/movie?query=${encodeURIComponent(query)}`
    );
  }

  async function selectGenre(genreId) {
    setActiveGenre(genreId);
    setActivePage("Home");
    setSearch("");

    if (genreId === "all") {
      if (API_KEY) {
        await fetchMovies(`${BASE_URL}/trending/movie/week`);
      } else {
        setMovies(fallbackMovies);
      }
      return;
    }

    if (!API_KEY) {
      setMovies(
        fallbackMovies.filter(movie =>
          movie.genre_ids?.includes(genreId)
        )
      );
      return;
    }

    await fetchMovies(
      `${BASE_URL}/discover/movie?with_genres=${genreId}&sort_by=popularity.desc`
    );
  }

  function toggleWatchlist(movie) {
    const exists = watchlist.some(item => item.id === movie.id);

    if (exists) {
      setWatchlist(watchlist.filter(item => item.id !== movie.id));
    } else {
      setWatchlist([...watchlist, movie]);
    }
  }

  function isSaved(id) {
    return watchlist.some(movie => movie.id === id);
  }

  function showHome() {
    setActivePage("Home");
    setSearch("");
    setActiveGenre("all");

    if (API_KEY) {
      fetchMovies(`${BASE_URL}/trending/movie/week`);
    } else {
      setMovies(fallbackMovies);
      setApiError("Add your TMDB API key in the .env file to load live movies.");
    }
  }

  function showWatchlist() {
    setActivePage("My List");
    setMovies(watchlist);
    setActiveGenre("all");
    setApiError("");
  }

  function showPopular() {
    setActivePage("Popular");
    setActiveGenre("all");

    if (API_KEY) {
      fetchMovies(`${BASE_URL}/movie/popular`);
    } else {
      setMovies(fallbackMovies);
      setApiError("Add your TMDB API key to load live popular movies.");
    }
  }

  function openMovie(movie) {
    setSelectedMovie(movie);
  }

  return (
    <div className="cinema-app">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <span>
            CINE<span className="brand-accent">SCOPE</span>
          </span>
        </div>

        <div className="side-label">MENU</div>

        <button
          className={`side-link ${activePage === "Home" ? "selected" : ""}`}
          onClick={showHome}
        >
          <span>⌂</span> Home
        </button>

        <button
          className={`side-link ${activePage === "Popular" ? "selected" : ""}`}
          onClick={showPopular}
        >
          <span>◈</span> Popular
        </button>

        <button
          className={`side-link ${activePage === "My List" ? "selected" : ""}`}
          onClick={showWatchlist}
        >
          <span>♡</span> My Watchlist
          <span className="list-count">{watchlist.length}</span>
        </button>

        <div className="side-divider" />
        <div className="side-label">DISCOVER</div>

        {genres.slice(1).map(genre => (
          <button
            key={genre.id}
            className="side-link"
            onClick={() => selectGenre(genre.id)}
          >
            <span className="genre-dot">•</span>
            {genre.name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="premium-card">
            <div className="premium-star">✦</div>
            <h4>Movie night?</h4>
            <p>Discover your next favourite film.</p>
            <button onClick={showPopular}>Explore now ↗</button>
          </div>

          <p className="side-version">CineScope · Movie Discovery</p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-area">

        {/* TOP NAVIGATION */}
        <header className="topbar">
          <div className="mobile-brand">
            CINE<span>SCOPE.</span>
          </div>

          <div className="breadcrumb">
            Discover <span>/</span>
            <strong>{activePage}</strong>
          </div>

          <form className="search-box" onSubmit={handleSearch}>
            <span>⌕</span>

            <input
              type="search"
              placeholder="Search movies, titles..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            <button type="submit">Search</button>
          </form>

          <div className="profile">
            <div className="profile-avatar">CS</div>
          </div>
        </header>

        {/* FEATURED MOVIE */}
        {activePage === "Home" && (
          <section className="hero-banner">
            <img
              className="hero-backdrop"
              src={
                featuredMovie.backdrop_path
                  ? `${IMAGE_URL}original${featuredMovie.backdrop_path}`
                  : "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1600"
              }
              alt={featuredMovie.title}
            />

            <div className="hero-shade" />

            <div className="hero-content">
              <div className="featured-label">
                <span /> FEATURED FILM
              </div>

              <h1>{featuredMovie.title}</h1>

              <div className="hero-meta">
                <span className="rating">
                  ★ {featuredMovie.vote_average?.toFixed(1) || "8.5"}
                </span>

                <span>
                  {featuredMovie.release_date?.slice(0, 4) || "2026"}
                </span>

                <span className="quality">HD</span>
                <span>Movie</span>
              </div>

              <p>
                {featuredMovie.overview ||
                  "Discover an unforgettable cinematic experience."}
              </p>

              <div className="hero-actions">
                <button
                  className="primary-action"
                  onClick={() => openMovie(featuredMovie)}
                >
                  <span>▶</span> Explore Movie
                </button>

                <button
                  className="secondary-action"
                  onClick={() => toggleWatchlist(featuredMovie)}
                >
                  {isSaved(featuredMovie.id)
                    ? "✓ Added to List"
                    : "+ Add to List"}
                </button>
              </div>
            </div>

            <div className="hero-pagination">
              <span className="pagination-active" />
              <span />
              <span />
              <span />
            </div>

            <div className="hero-index">
              01 <span>/ 04</span>
            </div>
          </section>
        )}

        {/* MOVIE COLLECTION */}
        <section className="movie-section">
          <div className="section-top">
            <div>
              <span className="section-kicker">
                {activePage === "My List"
                  ? "YOUR COLLECTION"
                  : "HANDPICKED FOR YOU"}
              </span>

              <h2>
                {activePage === "My List"
                  ? "My Watchlist"
                  : activePage === "Search"
                  ? "Search Results"
                  : activePage === "Popular"
                  ? "Popular Movies"
                  : "Trending Now"}

                <span className="heading-dot">.</span>
              </h2>
            </div>

            <span className="movie-total">
              {movies.length} TITLES
            </span>
          </div>

          {/* GENRE FILTER */}
          <div className="genre-tabs">
            {genres.map(genre => (
              <button
                key={genre.id}
                className={
                  String(activeGenre) === String(genre.id)
                    ? "genre-tab active"
                    : "genre-tab"
                }
                onClick={() => selectGenre(genre.id)}
              >
                {genre.name}
              </button>
            ))}
          </div>

          {/* API ERROR */}
          {apiError && (
            <div className="api-notice">
              <span>ⓘ</span> {apiError}
            </div>
          )}

          {/* LOADING */}
          {loading ? (
            <div className="loading-state">
              <div className="loader" />
              <p>Finding great movies...</p>
            </div>
          ) : movies.length === 0 ? (
            <div className="empty-state">
              <div>▱</div>
              <h3>No movies found</h3>
              <p>
                Try another search or explore a different category.
              </p>
              <button onClick={showHome}>Back to Home</button>
            </div>
          ) : (
            <div className="movie-grid">
              {movies.map((movie, index) => (
                <article className="movie-card" key={movie.id}>
                  <div
                    className="poster-wrap"
                    onClick={() => openMovie(movie)}
                  >
                    <img
                      src={
                        movie.poster_path
                          ? `${IMAGE_URL}w500${movie.poster_path}`
                          : "https://placehold.co/500x750/171923/ffffff?text=No+Poster"
                      }
                      alt={movie.title}
                      loading="lazy"
                    />

                    <div className="poster-overlay">
                      <button className="quick-view">
                        View Details ↗
                      </button>
                    </div>

                    <span className="poster-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="poster-rating">
                      ★ {movie.vote_average?.toFixed(1) || "N/A"}
                    </span>

                    <button
                      className={`save-button ${
                        isSaved(movie.id) ? "saved" : ""
                      }`}
                      title="Add to watchlist"
                      onClick={e => {
                        e.stopPropagation();
                        toggleWatchlist(movie);
                      }}
                    >
                      {isSaved(movie.id) ? "♥" : "♡"}
                    </button>
                  </div>

                  <div className="movie-info">
                    <h3 onClick={() => openMovie(movie)}>
                      {movie.title}
                    </h3>

                    <div>
                      <span>
                        {movie.release_date?.slice(0, 4) ||
                          "Release TBA"}
                      </span>

                      <span className="movie-type">MOVIE</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="main-footer">
          <span>© 2026 CINESCOPE</span>
          <span>
            MADE FOR MOVIE LOVERS <b>✦</b>
          </span>
        </footer>
      </main>

      {/* MOVIE DETAILS MODAL */}
      {selectedMovie && (
        <div
          className="detail-overlay"
          onClick={() => setSelectedMovie(null)}
        >
          <div
            className="detail-modal"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="detail-close"
              onClick={() => setSelectedMovie(null)}
            >
              ×
            </button>

            <div className="detail-image">
              <img
                src={
                  selectedMovie.backdrop_path
                    ? `${IMAGE_URL}w1280${selectedMovie.backdrop_path}`
                    : `${IMAGE_URL}w500${selectedMovie.poster_path}`
                }
                alt={selectedMovie.title}
              />

              <div className="detail-image-shade" />
            </div>

            <div className="detail-content">
              <span className="section-kicker">
                MOVIE DETAILS
              </span>

              <h2>{selectedMovie.title}</h2>

              <div className="detail-meta">
                <span className="rating">
                  ★ {selectedMovie.vote_average?.toFixed(1) || "N/A"}
                </span>

                <span>
                  {selectedMovie.release_date ||
                    "Release date unavailable"}
                </span>

                <span>HD</span>
              </div>

              <p>
                {selectedMovie.overview ||
                  "No description available for this movie."}
              </p>

              <button
                className="primary-action"
                onClick={() => toggleWatchlist(selectedMovie)}
              >
                {isSaved(selectedMovie.id)
                  ? "✓ Remove from Watchlist"
                  : "+ Add to Watchlist"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
