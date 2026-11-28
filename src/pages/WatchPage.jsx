import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Calendar,
  Clock,
  Bookmark,
  BookmarkCheck,
  Eye,
  EyeOff,
  Play,
  Film,
  Sparkles,
  Tv
} from 'lucide-react';
import { useMovies } from '../context/MovieContext';
import { api } from '../services/api';
import { getSimilarMovies } from '../utils/recommendationEngine';
import { StreamPlayer } from '../components/StreamPlayer';
import { MoviePoster } from '../components/MoviePoster';

export const WatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    movies,
    mergeMovies,
    isInAnyPlaylist,
    openSaveToPlaylist,
    toggleWatched,
    isWatched,
    rateMovie,
    userRatings
  } = useMovies();

  const [fetchedMovie, setFetchedMovie] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const localMovie = (movies || []).find(
    (m) => String(m.id) === String(id) || String(m.tmdbId) === String(id)
  );
  const movie = localMovie || fetchedMovie;

  useEffect(() => {
    window.scrollTo(0, 0);
    setFetchedMovie(null);
    if (localMovie || !id) return;

    let mounted = true;
    setIsLoading(true);
    api
      .getMovieById(id)
      .then((res) => {
        if (!mounted) return;
        if (res?.data) {
          setFetchedMovie(res.data);
          mergeMovies([res.data, ...(res.similarMovies || [])]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [id, localMovie]);

  if (isLoading && !movie) {
    return (
      <div className="min-h-screen pt-32 pb-20 px-4 text-center">
        <Tv className="w-12 h-12 mx-auto text-cinema-accent animate-pulse mb-4" />
        <p className="text-slate-300 text-sm">Loading Movie+ Theater Stream...</p>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen pt-32 pb-20 px-4 text-center">
        <Film className="w-16 h-16 mx-auto text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Stream Not Found</h2>
        <p className="text-slate-400 text-sm mb-6">
          Could not find movie "{id}" in the Movie+ streaming catalog.
        </p>
        <Link
          to="/discover"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cinema-accent text-white font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Browse Catalog
        </Link>
      </div>
    );
  }

  const upNextQueue = getSimilarMovies(movie, movies, 8);
  const nextMovie = upNextQueue[0] || null;
  const isSaved = isInAnyPlaylist(movie.id);
  const watchedStatus = isWatched(movie.id);
  const currentRating = userRatings[movie.id] || 0;

  return (
    <div className="relative min-h-screen pt-20 pb-20 overflow-hidden">
      {/* Ambient Atmospheric Backdrop Glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden opacity-30">
        <img
          src={movie.backdrop || movie.poster}
          alt=""
          className="w-full h-full object-cover blur-3xl scale-110"
        />
        <div className="absolute inset-0 ambient-backdrop-fade" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Theater Breadcrumb Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(`/movie/${movie.id}`)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Movie Details
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cinema-accent/15 text-cinema-accent border border-cinema-accent/30 font-bold">
                <Tv className="w-3 h-3" />
                Movie+ Native Theater
              </span>
              <span>•</span>
              <span>Self-Hosted HTTP Range Stream</span>
            </div>
          </div>

          <span className="text-[11px] text-slate-400 hidden md:inline">
            Shortcuts: <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">Space</kbd> Play/Pause •{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">C</kbd> Captions •{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">F</kbd> Fullscreen
          </span>
        </div>

        {/* Main Theater Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          {/* Left: Video Player + Now Playing Info */}
          <div className="space-y-5 min-w-0">
            <StreamPlayer
              movie={movie}
              nextMovie={nextMovie}
              onSelectMovie={(next) => navigate(`/watch/${next.id}`)}
              autoPlay={true}
            />

            {/* Now Playing Metadata Panel */}
            <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-cinema-cyan/15 text-cinema-cyan border border-cinema-cyan/30 font-bold">
                      {movie.genres?.[0] || 'Cinema'}
                    </span>
                    <span className="flex items-center gap-1 font-bold text-cinema-gold tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-cinema-gold" />
                      {movie.rating}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="flex items-center gap-1 text-slate-300 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {movie.year}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="flex items-center gap-1 text-slate-300 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {movie.runtime}
                    </span>
                  </div>

                  <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight">
                    {movie.title}
                  </h1>
                  {movie.tagline && (
                    <p className="text-xs sm:text-sm italic text-slate-400">"{movie.tagline}"</p>
                  )}
                </div>

                {/* Quick Interactive Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => openSaveToPlaylist(movie)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      isSaved
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                    }`}
                  >
                    {isSaved ? <BookmarkCheck className="w-4 h-4 text-emerald-400" /> : <Bookmark className="w-4 h-4" />}
                    {isSaved ? 'Saved' : 'Save / Playlist'}
                  </button>

                  <button
                    onClick={() => toggleWatched(movie.id)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      watchedStatus
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {watchedStatus ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4" />}
                    {watchedStatus ? 'Watched' : 'Mark Watched'}
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{movie.description}</p>

              {/* Director & Interactive Star Rating */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10">
                <div className="text-xs text-slate-400">
                  Directed by <strong className="text-white">{movie.director}</strong>
                  {movie.cast?.length > 0 && (
                    <span>
                      {' '}
                      • Starring{' '}
                      <strong className="text-slate-200">
                        {movie.cast.slice(0, 3).map((c) => c.name).join(', ')}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Your Rating:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => rateMovie(movie.id, star)}
                      className="p-0.5 hover:scale-125 transition-transform"
                      title={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= currentRating
                            ? 'text-cinema-gold fill-cinema-gold'
                            : 'text-slate-600 hover:text-slate-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Up Next Streaming Queue */}
          <aside className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cinema-cyan">
                  <Sparkles className="w-3.5 h-3.5" />
                  Up Next Queue
                </div>
                <h2 className="font-display font-bold text-base text-white mt-0.5">
                  Similar Titles to Stream
                </h2>
              </div>
            </div>

            <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
              {upNextQueue.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigate(`/watch/${item.id}`)}
                  className="w-full flex items-center gap-3 p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-transparent hover:border-white/10 transition-all text-left group"
                >
                  <div className="relative w-14 aspect-[2/3] rounded-lg overflow-hidden shrink-0">
                    <MoviePoster
                      src={item.poster}
                      alt={item.title}
                      title={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="cinema-dark-surface absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Play className="w-4 h-4 text-white fill-white" />
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white group-hover:text-cinema-cyan transition-colors truncate">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      <span className="text-cinema-gold font-semibold">★ {item.rating}</span>
                      <span>•</span>
                      <span>{item.year}</span>
                      {item.matchPercentage && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-400 font-semibold">{item.matchPercentage}%</span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.genres?.slice(0, 2).join(' • ')}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
