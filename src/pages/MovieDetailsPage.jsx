import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star,
  Bookmark,
  BookmarkCheck,
  Eye,
  EyeOff,
  Share2,
  Calendar,
  Clock,
  Film,
  Users,
  ArrowLeft,
  Check,
  Tv
} from 'lucide-react';
import { useMovies } from '../context/MovieContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { MoviePoster } from '../components/MoviePoster';
import { MovieCarousel } from '../components/MovieCarousel';
import { getSimilarMovies } from '../utils/recommendationEngine';
import { loadYouTubeIframeApi } from '../utils/youtubeApi';

export const MovieDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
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
  const [isLoadingMovie, setIsLoadingMovie] = useState(false);
  const [isAmbientVideoReady, setIsAmbientVideoReady] = useState(false);
  const ambientBgRef = useRef(null);
  const ambientPlayerRef = useRef(null);

  const localMovie = (movies || []).find((m) => String(m.id) === String(id) || String(m.tmdbId) === String(id));
  const movie = localMovie || fetchedMovie;
  const ambientTrailerId = (movie?.trailerId || '').trim();

  // Play a muted, looping slow-motion (0.5x) background video behind the details header
  useEffect(() => {
    setIsAmbientVideoReady(false);
    if (!ambientTrailerId) return undefined;

    let cancelled = false;
    let revealTimer = null;

    const clearRevealTimer = () => {
      if (revealTimer) {
        clearTimeout(revealTimer);
        revealTimer = null;
      }
    };

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ambientBgRef.current || !YT?.Player) return;

        ambientBgRef.current.innerHTML = '';
        const mountNode = document.createElement('div');
        mountNode.className = 'w-full h-full';
        ambientBgRef.current.appendChild(mountNode);

        const player = new YT.Player(mountNode, {
          host: 'https://www.youtube-nocookie.com',
          videoId: ambientTrailerId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            playsinline: 1,
            fs: 0,
            cc_load_policy: 0,
            origin: window.location.origin
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const p = event.target;
              ambientPlayerRef.current = p;
              try {
                const iframe = p.getIframe?.();
                if (iframe) {
                  iframe.className = 'w-full h-full pointer-events-none';
                }
                p.mute();
                p.setPlaybackRate(0.5);
                p.playVideo();
              } catch {
                // ignore ready sync errors
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const YTState = window.YT?.PlayerState || {};
              if (event.data === YTState.PLAYING) {
                try {
                  event.target.setPlaybackRate(0.5);
                } catch {
                  // ignore rate errors
                }
                // Wait for YouTube's initial center icon fade-out before revealing video
                clearRevealTimer();
                revealTimer = setTimeout(() => {
                  if (!cancelled) setIsAmbientVideoReady(true);
                }, 1200);
              } else if (event.data === YTState.ENDED) {
                clearRevealTimer();
                setIsAmbientVideoReady(false);
                try {
                  event.target.seekTo(0, true);
                  event.target.playVideo();
                } catch {
                  // ignore loop errors
                }
              } else if (event.data === YTState.PAUSED || event.data === YTState.BUFFERING) {
                clearRevealTimer();
                setIsAmbientVideoReady(false);
              }
            },
            onError: () => {
              clearRevealTimer();
              if (!cancelled) setIsAmbientVideoReady(false);
            }
          }
        });

        ambientPlayerRef.current = player;
      })
      .catch(() => {
        if (!cancelled) setIsAmbientVideoReady(false);
      });

    return () => {
      cancelled = true;
      clearRevealTimer();
      if (ambientPlayerRef.current) {
        try {
          ambientPlayerRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        ambientPlayerRef.current = null;
      }
      if (ambientBgRef.current) {
        ambientBgRef.current.innerHTML = '';
      }
    };
  }, [ambientTrailerId]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setFetchedMovie(null);
    if (localMovie || !id) return;

    let isMounted = true;
    setIsLoadingMovie(true);
    api
      .getMovieById(id)
      .then((res) => {
        if (!isMounted) return;
        if (res?.data) {
          setFetchedMovie(res.data);
          mergeMovies([res.data, ...(res.similarMovies || [])]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoadingMovie(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id, localMovie]);

  if (isLoadingMovie && !movie) {
    return (
      <div className="min-h-screen pt-36 pb-20 px-4 text-center">
        <Film className="w-12 h-12 mx-auto text-cinema-cyan animate-pulse mb-4" />
        <p className="text-slate-300 text-sm">Loading movie details...</p>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen pt-36 pb-20 px-4 text-center">
        <Film className="w-16 h-16 mx-auto text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Movie Not Found</h2>
        <p className="text-slate-400 text-sm mb-6">
          The requested movie id "{id}" does not exist in our catalog.
        </p>
        <Link
          to="/discover"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cinema-accent text-white font-medium text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Discover
        </Link>
      </div>
    );
  }

  const isSaved = isInAnyPlaylist(movie.id);
  const watchedStatus = isWatched(movie.id);
  const currentRating = userRatings[movie.id] || 0;
  const similarMovies = getSimilarMovies(movie, movies, 8);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast(`Link for "${movie.title}" copied to clipboard!`, 'info');
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Top Large Cinematic Backdrop (static image crossfades into 0.5x slow-motion ambient trailer) */}
      <div className="relative w-full h-[55vh] sm:h-[65vh] lg:h-[72vh] overflow-hidden">
        <img
          src={movie.backdrop}
          alt={movie.title}
          className="w-full h-full object-cover object-center filter brightness-[0.42] animate-ken-burns"
        />
        {ambientTrailerId && (
          <div
            className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
              isAmbientVideoReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div
              ref={ambientBgRef}
              className="absolute inset-x-0 -top-[120px] h-[calc(100%+240px)] scale-110 filter brightness-[0.6]"
            />
          </div>
        )}
        <div className="absolute inset-0 backdrop-vignette-t" />
        <div className="absolute inset-0 backdrop-vignette-r w-full" />

        <div className="absolute top-24 left-4 sm:left-8 z-20">
          <button
            onClick={() => navigate(-1)}
            className="cinema-dark-surface flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/65 hover:bg-black/80 border border-white/15 text-white backdrop-blur-md text-xs font-semibold transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>
      </div>

      {/* Main Movie Content Overlay Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-36 sm:-mt-48 relative z-20">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12 items-start">
          {/* Left Column: Movie Poster & Rating Widget */}
          <div className="w-48 sm:w-64 lg:w-72 shrink-0 mx-auto md:mx-0">
            <div className="rounded-2xl overflow-hidden shadow-theater border border-white/10 aspect-[2/3] relative group">
              <MoviePoster
                src={movie.poster}
                alt={movie.title}
                title={movie.title}
                genres={movie.genres}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => navigate(`/watch/${movie.id}`)}
                className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity backdrop-blur-sm"
              >
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cinema-accent text-white font-bold text-xs shadow-glow-red">
                  <Tv className="w-4 h-4" />
                  Stream in Theater
                </div>
              </button>
            </div>

            {/* User Rating Widget Card */}
            <div className="mt-5 p-4 rounded-2xl surface-card text-center">
              <p className="text-xs font-semibold text-slate-200 mb-2">
                Your Rating for this Film
              </p>
              <div className="flex items-center justify-center gap-1.5 mb-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => rateMovie(movie.id, star)}
                    className="p-1 hover:scale-125 transition-transform"
                    title={`Rate ${star} Stars`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= currentRating
                          ? 'text-cinema-gold fill-cinema-gold'
                          : 'text-slate-600 hover:text-slate-400'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">
                {currentRating > 0
                  ? `You rated this ${currentRating}/5 stars (Updated recommendation weights)`
                  : 'Click stars to rate and calibrate your AI recommendations'}
              </p>
            </div>
          </div>

          {/* Right Column: Metadata, Description & Cast */}
          <div className="flex-1 min-w-0 space-y-6 pt-2">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-white/[0.06] text-cinema-cyan border border-white/10">
                  {movie.genres?.[0]}
                </span>
                <span className="px-2 py-0.5 rounded text-xs font-bold bg-white/[0.06] text-slate-300 border border-white/10">
                  {movie.certification || 'PG-13'}
                </span>
                {watchedStatus && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <Check className="w-3 h-3" /> Watched by You
                  </span>
                )}
              </div>

              <h1 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight">
                {movie.title}
              </h1>

              {movie.tagline && (
                <p className="text-sm sm:text-base italic text-slate-300 font-medium mt-1.5">
                  "{movie.tagline}"
                </p>
              )}
            </div>

            {/* Ratings & Technical Specs Row */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6 py-3.5 px-5 rounded-2xl surface-card tabular-nums">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cinema-gold/15 border border-cinema-gold/30 flex items-center justify-center">
                  <Star className="w-5 h-5 text-cinema-gold fill-cinema-gold" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">
                    {movie.rating} <span className="text-xs text-slate-400 font-normal">/ 10</span>
                  </div>
                  <div className="text-[10px] text-slate-400">{movie.voteCount} reviews</div>
                </div>
              </div>

              <div className="h-8 w-px bg-white/10" />

              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <div>
                  <div className="text-xs font-bold text-white">{movie.year}</div>
                  <div className="text-[10px] text-slate-400">Release Year</div>
                </div>
              </div>

              <div className="h-8 w-px bg-white/10" />

              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <div>
                  <div className="text-xs font-bold text-white">{movie.runtime}</div>
                  <div className="text-[10px] text-slate-400">Duration</div>
                </div>
              </div>

              <div className="h-8 w-px bg-white/10" />

              <div>
                <div className="text-xs font-bold text-white truncate max-w-[160px]">{movie.director}</div>
                <div className="text-[10px] text-slate-400">Director</div>
              </div>
            </div>

            {/* Genre Tags */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 mr-1 font-medium">Genres:</span>
              {movie.genres.map((g) => (
                <Link
                  key={g}
                  to={`/discover?genre=${g}`}
                  className="px-3 py-1 rounded-xl text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white transition-colors"
                >
                  {g}
                </Link>
              ))}
            </div>

            {/* Action Buttons Row */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => navigate(`/watch/${movie.id}`)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-cinema-accent hover:bg-cinema-accentHover text-white font-bold text-sm shadow-glow-red hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <Tv className="w-4 h-4" />
                Stream in Theater
              </button>

              <button
                onClick={() => openSaveToPlaylist(movie)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium text-sm border backdrop-blur-md transition-all ${
                  isSaved
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                    : 'bg-white/[0.05] border-white/10 text-white hover:bg-white/10'
                }`}
              >
                {isSaved ? <BookmarkCheck className="w-4 h-4 text-emerald-400" /> : <Bookmark className="w-4 h-4" />}
                {isSaved ? 'Saved / Playlists' : 'Save to Playlist'}
              </button>

              <button
                onClick={() => toggleWatched(movie.id)}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium text-sm border transition-all ${
                  watchedStatus
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-white/[0.05] border-white/10 text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title={watchedStatus ? 'Mark as unwatched' : 'Mark as watched'}
              >
                {watchedStatus ? <Eye className="w-4 h-4 text-emerald-400" /> : <EyeOff className="w-4 h-4" />}
                <span>{watchedStatus ? 'Watched' : 'Mark Watched'}</span>
              </button>

              <button
                onClick={handleShare}
                className="p-3 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition-all"
                title="Share Movie Link"
                aria-label="Share movie link"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            {/* Synopsis */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Storyline Overview
              </h3>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                {movie.description}
              </p>
            </div>

            {/* Cast & Crew Section */}
            {movie.cast && movie.cast.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-cinema-cyan" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Lead Cast & Characters
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {movie.cast.map((actor, idx) => (
                    <Link
                      key={idx}
                      to={`/discover?search=${encodeURIComponent(actor.name)}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl surface-card hover:border-cinema-cyan/40 transition-all group"
                      title={`Find movies starring ${actor.name}`}
                    >
                      <img
                        src={actor.avatar}
                        alt={actor.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0 ring-1 ring-white/15 group-hover:ring-cinema-cyan transition-all"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white group-hover:text-cinema-cyan transition-colors truncate">
                          {actor.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">{actor.role}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Similar Movies Section */}
      <div className="mt-16 border-t border-white/10 pt-8">
        <MovieCarousel
          title={`More Like "${movie.title}"`}
          subtitle="Content similarity based on matching genres, keywords, themes, and directorial tone"
          movies={similarMovies}
          badge="Related Titles"
          showMatchScore={true}
        />
      </div>
    </div>
  );
};
