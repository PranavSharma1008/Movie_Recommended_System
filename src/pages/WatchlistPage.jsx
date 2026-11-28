import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Trash2,
  Check,
  Star,
  Film,
  Tv,
  ListVideo,
  Plus,
  FolderPlus,
  Play
} from 'lucide-react';
import { useMovies } from '../context/MovieContext';
import { useAuth } from '../context/AuthContext';
import { MoviePoster } from '../components/MoviePoster';

export const WatchlistPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    watchlist,
    watched,
    movies,
    playlists,
    toggleWatchlist,
    toggleWatched,
    createPlaylist,
    deletePlaylist,
    toggleMovieInPlaylist,
    openSaveToPlaylist
  } = useMovies();

  const [selectedPlaylistId, setSelectedPlaylistId] = useState('watchlist'); // 'watchlist' | playlist.id
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unwatched' | 'watched'
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'rating' | 'year' | 'runtime'
  const [showNewPlaylistForm, setShowNewPlaylistForm] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');

  const activePlaylist = useMemo(
    () => (playlists || []).find((p) => p.id === selectedPlaylistId) || null,
    [playlists, selectedPlaylistId]
  );

  // Active IDs come from either Default Watchlist or the chosen Custom Playlist
  const activeMovieIds = useMemo(() => {
    if (selectedPlaylistId === 'watchlist' || !activePlaylist) {
      return watchlist || [];
    }
    return activePlaylist.movieIds || [];
  }, [selectedPlaylistId, activePlaylist, watchlist]);

  const queueMovies = useMemo(() => {
    return activeMovieIds
      .map((id) =>
        (movies || []).find((m) => String(m.id) === String(id) || String(m.tmdbId) === String(id))
      )
      .filter(Boolean);
  }, [activeMovieIds, movies]);

  const totalRuntimeMinutes = useMemo(() => {
    return queueMovies.reduce((acc, m) => acc + (m.runtimeMinutes || 120), 0);
  }, [queueMovies]);

  const totalHours = Math.floor(totalRuntimeMinutes / 60);
  const remainingMins = totalRuntimeMinutes % 60;

  const displayMovies = useMemo(() => {
    return queueMovies
      .filter((movie) => {
        const isMovieWatched = (watched || []).some(
          (id) => String(id) === String(movie.id) || String(id) === String(movie.tmdbId)
        );
        if (filterMode === 'unwatched') return !isMovieWatched;
        if (filterMode === 'watched') return isMovieWatched;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'year') return b.year - a.year;
        if (sortBy === 'runtime') return (b.runtimeMinutes || 0) - (a.runtimeMinutes || 0);
        return 0;
      });
  }, [queueMovies, filterMode, sortBy, watched]);

  const watchedInQueueCount = queueMovies.filter((m) =>
    (watched || []).some((id) => String(id) === String(m.id) || String(id) === String(m.tmdbId))
  ).length;

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    const created = await createPlaylist(newPlaylistName, newPlaylistDesc);
    if (created) {
      setNewPlaylistName('');
      setNewPlaylistDesc('');
      setShowNewPlaylistForm(false);
      setSelectedPlaylistId(created.id);
    }
  };

  const handleDeleteCurrentPlaylist = async () => {
    if (!activePlaylist) return;
    const idToDelete = activePlaylist.id;
    setSelectedPlaylistId('watchlist');
    await deletePlaylist(idToDelete);
  };

  const handleRemoveFromActive = (movieId) => {
    if (selectedPlaylistId === 'watchlist' || !activePlaylist) {
      toggleWatchlist(movieId);
    } else {
      toggleMovieInPlaylist(activePlaylist.id, movieId);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Header and Stats Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-8">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-cinema-accent text-xs font-semibold mb-2">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved Queue & Playlists</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight">
            My Watchlist
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Organize movies into your Watchlist or custom YouTube-style playlists.
          </p>
        </div>

        {/* Stats Pill Card */}
        {queueMovies.length > 0 && (
          <div className="flex items-center gap-4 sm:gap-6 p-4 rounded-2xl surface-card text-xs tabular-nums">
            <div>
              <p className="text-slate-400">Total Saved</p>
              <p className="text-lg font-extrabold text-white">{queueMovies.length}</p>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <p className="text-slate-400">Completed</p>
              <p className="text-lg font-extrabold text-emerald-400">{watchedInQueueCount}</p>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <p className="text-slate-400">Total Duration</p>
              <p className="text-lg font-extrabold text-white">
                {totalHours}h {remainingMins}m
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Custom Playlists Bar (YouTube-style) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {/* Default Watchlist Chip */}
            <button
              onClick={() => setSelectedPlaylistId('watchlist')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                selectedPlaylistId === 'watchlist' || !activePlaylist
                  ? 'bg-cinema-accent text-white border-cinema-accent shadow-glow-red'
                  : 'surface-card text-slate-300 hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>My Watchlist</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/25 tabular-nums">
                {(watchlist || []).length}
              </span>
            </button>

            {/* User Custom Playlists */}
            {(playlists || []).map((pl) => {
              const active = selectedPlaylistId === pl.id;
              return (
                <button
                  key={pl.id}
                  onClick={() => setSelectedPlaylistId(pl.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                    active
                      ? 'bg-cinema-accent text-white border-cinema-accent shadow-glow-red'
                      : 'surface-card text-slate-300 hover:text-white'
                  }`}
                >
                  <ListVideo className="w-3.5 h-3.5" />
                  <span>{pl.name}</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/25 tabular-nums">
                    {(pl.movieIds || []).length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {queueMovies.length > 0 && (
              <button
                onClick={() => navigate(`/watch/${queueMovies[0].id}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-emerald-400" />
                Stream Queue
              </button>
            )}

            {isAuthenticated && (
              <button
                onClick={() => setShowNewPlaylistForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-white transition-all"
              >
                <Plus className="w-3.5 h-3.5 text-cinema-accent" />
                Create Playlist
              </button>
            )}
          </div>
        </div>

        {/* Inline Create Playlist Form */}
        {showNewPlaylistForm && (
          <form
            onSubmit={handleCreatePlaylist}
            className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
          >
            <div className="flex-1">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Playlist Name
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={60}
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="e.g. Weekend Sci-Fi Marathon"
                className="w-full px-3.5 py-2 rounded-xl bg-cinema-900/60 border border-cinema-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cinema-accent"
              />
            </div>

            <div className="flex-1">
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Description (Optional)
              </label>
              <input
                type="text"
                maxLength={200}
                value={newPlaylistDesc}
                onChange={(e) => setNewPlaylistDesc(e.target.value)}
                placeholder="Movies to watch with friends..."
                className="w-full px-3.5 py-2 rounded-xl bg-cinema-900/60 border border-cinema-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cinema-accent"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowNewPlaylistForm(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cinema-accent hover:bg-cinema-accentHover text-white text-xs font-bold shadow-glow-red"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Create
              </button>
            </div>
          </form>
        )}

        {/* Active Custom Playlist Info Banner */}
        {activePlaylist && (
          <div className="surface-card rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base text-white flex items-center gap-2">
                <ListVideo className="w-4 h-4 text-cinema-accent" />
                {activePlaylist.name}
              </h2>
              {activePlaylist.description && (
                <p className="text-xs text-slate-400 mt-0.5">{activePlaylist.description}</p>
              )}
            </div>
            <button
              onClick={handleDeleteCurrentPlaylist}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Playlist
            </button>
          </div>
        )}
      </div>

      {queueMovies.length === 0 ? (
        <div className="py-24 text-center glass-panel rounded-3xl p-8 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center mx-auto mb-4 text-cinema-accent">
            {activePlaylist ? <ListVideo className="w-8 h-8" /> : <Bookmark className="w-8 h-8" />}
          </div>
          <h2 className="text-xl font-bold text-white mb-2">
            {activePlaylist ? `"${activePlaylist.name}" is Empty` : 'Your Watchlist is Empty'}
          </h2>
          <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto leading-relaxed">
            {activePlaylist
              ? 'Click the bookmark icon on any movie to save it into this playlist!'
              : "You haven't added any movies to your watchlist yet. Explore our discovery catalog to start building your queue!"}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/discover"
              className="px-6 py-2.5 rounded-xl bg-cinema-accent hover:bg-cinema-accentHover text-white text-xs font-bold shadow-glow-red transition-all flex items-center gap-2"
            >
              <Film className="w-4 h-4" />
              Discover Movies
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Controls: Filter & Sort */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex p-1 rounded-xl surface-card text-xs font-medium">
              <button
                onClick={() => setFilterMode('all')}
                className={`px-4 py-2 rounded-lg transition-all ${
                  filterMode === 'all'
                    ? 'bg-cinema-accent text-white shadow-sm font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All Movies ({queueMovies.length})
              </button>
              <button
                onClick={() => setFilterMode('unwatched')}
                className={`px-4 py-2 rounded-lg transition-all ${
                  filterMode === 'unwatched'
                    ? 'bg-cinema-accent text-white shadow-sm font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                To Watch ({queueMovies.length - watchedInQueueCount})
              </button>
              <button
                onClick={() => setFilterMode('watched')}
                className={`px-4 py-2 rounded-lg transition-all ${
                  filterMode === 'watched'
                    ? 'bg-cinema-accent text-white shadow-sm font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Watched ({watchedInQueueCount})
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="surface-card text-white px-3 py-2 rounded-xl focus:outline-none cursor-pointer"
              >
                <option value="default">Date Added</option>
                <option value="rating">Highest Rated</option>
                <option value="year">Release Year (Newest)</option>
                <option value="runtime">Duration (Longest)</option>
              </select>
            </div>
          </div>

          {/* Queue Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayMovies.map((movie) => {
              const isMovieWatched = (watched || []).some(
                (id) => String(id) === String(movie.id) || String(id) === String(movie.tmdbId)
              );

              return (
                <div
                  key={movie.id}
                  className="p-3.5 rounded-2xl surface-card hover:border-white/20 transition-all flex gap-3.5 items-start group relative hover:shadow-xl"
                >
                  <Link
                    to={`/movie/${movie.id}`}
                    className="w-24 aspect-[2/3] rounded-xl overflow-hidden shrink-0 shadow-md group-hover:scale-105 transition-transform"
                  >
                    <MoviePoster
                      src={movie.poster}
                      alt={movie.title}
                      title={movie.title}
                      genres={movie.genres}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <Link
                          to={`/movie/${movie.id}`}
                          className="font-bold text-white text-sm hover:text-cinema-cyan transition-colors truncate"
                          title={movie.title}
                        >
                          {movie.title}
                        </Link>
                        <span className="flex items-center gap-0.5 text-xs font-bold text-cinema-gold tabular-nums">
                          <Star className="w-3 h-3 fill-cinema-gold" />
                          {movie.rating}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1 tabular-nums">
                        <span>{movie.year}</span>
                        <span>•</span>
                        <span>{movie.runtime}</span>
                        <span>•</span>
                        <span className="text-slate-300">{movie.genres?.[0]}</span>
                      </div>

                      <p className="text-xs text-slate-400 line-clamp-2 mt-2 leading-relaxed">
                        {movie.description}
                      </p>
                    </div>

                    {/* Bottom Actions Row */}
                    <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-white/10">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => toggleWatched(movie.id)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                            isMovieWatched
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                              : 'bg-white/[0.06] border-white/10 text-slate-300 hover:text-white'
                          }`}
                          title={isMovieWatched ? 'Unmark as watched' : 'Mark as watched'}
                        >
                          <Check className="w-3 h-3" />
                          <span>{isMovieWatched ? 'Watched' : 'Mark Watched'}</span>
                        </button>

                        <Link
                          to={`/watch/${movie.id}`}
                          className="p-1.5 rounded-lg bg-cinema-accent/15 hover:bg-cinema-accent text-cinema-accent hover:text-white border border-cinema-accent/30 transition-colors"
                          title="Stream in Theater"
                          aria-label={`Open theater for ${movie.title}`}
                        >
                          <Tv className="w-3 h-3" />
                        </Link>

                        <button
                          onClick={() => openSaveToPlaylist(movie)}
                          className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-slate-300 hover:text-white border border-white/10 transition-colors"
                          title="Save to another playlist"
                          aria-label={`Save ${movie.title} to playlist`}
                        >
                          <ListVideo className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => handleRemoveFromActive(movie.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title={
                          activePlaylist
                            ? `Remove from "${activePlaylist.name}"`
                            : 'Remove from Watchlist'
                        }
                        aria-label={`Remove ${movie.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
