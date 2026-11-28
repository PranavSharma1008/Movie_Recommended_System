import React, { useState, useEffect } from 'react';
import {
  Plus,
  Check,
  Info,
  Star,
  Clock,
  Calendar,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Tv
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMovies } from '../context/MovieContext';

export const HeroBanner = () => {
  const { movies, isInAnyPlaylist, openSaveToPlaylist } = useMovies();
  const navigate = useNavigate();

  const heroMovies = React.useMemo(() => {
    if (!movies || movies.length === 0) return [];
    const featured = movies.filter(
      (m) => m.backdrop && (m.trending || m.popular || m.rating >= 8.2)
    );
    return featured.length >= 5 ? featured.slice(0, 5) : movies.slice(0, 5);
  }, [movies]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const currentMovie = heroMovies[currentIndex] || movies[0];

  useEffect(() => {
    if (isHovered || heroMovies.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % heroMovies.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [isHovered, heroMovies.length]);

  if (!currentMovie) return null;

  const isSaved = isInAnyPlaylist(currentMovie.id);

  return (
    <section
      className="cinema-dark-surface relative w-full min-h-[78vh] md:min-h-[86vh] flex items-end pb-14 md:pb-24 pt-28 overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Background Backdrop Image with Smooth Ken Burns */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          key={currentMovie.id}
          src={currentMovie.backdrop}
          alt={currentMovie.title}
          className="w-full h-full object-cover object-center animate-ken-burns"
        />
        {/* Balanced Cinema Vignettes (keeps backdrop vivid while preserving text legibility) */}
        <div className="absolute inset-0 bg-gradient-to-t from-cinema-950/90 via-cinema-950/30 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-cinema-950/85 via-cinema-950/35 to-transparent w-full md:w-3/5" />
      </div>

      {/* Hero Content + Spotlight Switcher */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="max-w-2xl space-y-4">
          {/* Spotlight Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-cinema-accent animate-pulse" />
            <span className="text-[11px] font-bold tracking-wider uppercase text-cinema-cyan flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" /> Spotlight Feature
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-[11px] font-semibold text-emerald-400">Movie+ Theater Ready</span>
          </div>

          {/* Title */}
          <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl text-white tracking-[-0.03em] leading-[1.05] drop-shadow-lg">
            {currentMovie.title}
          </h1>

          {/* Tagline */}
          {currentMovie.tagline && (
            <p className="text-sm sm:text-base font-medium italic text-slate-300/90 drop-shadow">
              "{currentMovie.tagline}"
            </p>
          )}

          {/* Metadata Badges */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-slate-300 tabular-nums">
            <span className="flex items-center gap-1 font-bold text-cinema-gold bg-black/50 px-2.5 py-1 rounded-lg border border-cinema-gold/30 backdrop-blur-md">
              <Star className="w-3.5 h-3.5 fill-cinema-gold" />
              {currentMovie.rating}
            </span>
            <span className="flex items-center gap-1 text-slate-200 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {currentMovie.year}
            </span>
            <span className="text-slate-600">•</span>
            <span className="flex items-center gap-1 text-slate-200 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {currentMovie.runtime}
            </span>
            <span className="text-slate-600">•</span>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-white/10 text-slate-200 border border-white/10">
              {currentMovie.certification || 'PG-13'}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 ml-0.5">
              {(currentMovie.genres || []).slice(0, 3).map((g) => (
                <span
                  key={g}
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.06] border border-white/10 text-slate-200 backdrop-blur-sm"
                >
                  {g}
                </span>
              ))}
            </div>
          </div>

          {/* Synopsis */}
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed line-clamp-3 max-w-xl">
            {currentMovie.description}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => navigate(`/watch/${currentMovie.id}`)}
              className="flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-cinema-accent hover:bg-cinema-accentHover text-white font-bold text-sm shadow-glow-red hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Tv className="w-4 h-4" />
              Stream Now
            </button>

            <button
              onClick={() => openSaveToPlaylist(currentMovie)}
              className={`flex items-center gap-2 px-4 py-3.5 rounded-xl font-medium text-sm border backdrop-blur-md transition-all ${
                isSaved
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-black/40 border-white/15 text-white hover:bg-white/10'
              }`}
            >
              {isSaved ? <Check className="w-4 h-4 text-emerald-400" /> : <Plus className="w-4 h-4" />}
              <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save / Playlist'}</span>
            </button>

            <button
              onClick={() => navigate(`/movie/${currentMovie.id}`)}
              className="flex items-center gap-1.5 px-4 py-3.5 rounded-xl bg-black/40 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white text-sm font-medium backdrop-blur-md transition-all"
              aria-label="View movie details"
            >
              <Info className="w-4 h-4" />
              <span>Details</span>
            </button>
          </div>
        </div>

        {/* Right Side: Interactive Spotlight Thumbnail Dock (Desktop) + Arrows */}
        <div className="flex flex-col items-end gap-3 shrink-0">
          <div className="hidden lg:flex items-center gap-2 p-1.5 rounded-2xl bg-black/55 border border-white/10 backdrop-blur-xl">
            {heroMovies.map((item, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative rounded-xl overflow-hidden transition-all duration-300 group/thumb ${
                    active
                      ? 'w-24 h-14 ring-2 ring-cinema-accent shadow-glow-red'
                      : 'w-14 h-14 opacity-55 hover:opacity-90'
                  }`}
                  title={item.title}
                  aria-label={`Spotlight ${item.title}`}
                >
                  <img
                    src={item.backdrop || item.poster}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  {active && (
                    <span className="absolute bottom-1 left-1.5 right-1.5 text-[9px] font-bold text-white truncate text-left">
                      {item.title}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentIndex((prev) => (prev - 1 + heroMovies.length) % heroMovies.length)}
              className="p-2 rounded-full bg-black/55 hover:bg-white/15 text-slate-300 hover:text-white border border-white/15 backdrop-blur-md transition-all"
              aria-label="Previous featured movie"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex lg:hidden items-center gap-1.5 px-2">
              {heroMovies.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === currentIndex ? 'w-6 bg-cinema-accent' : 'w-2 bg-slate-600 hover:bg-slate-400'
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>

            <button
              onClick={() => setCurrentIndex((prev) => (prev + 1) % heroMovies.length)}
              className="p-2 rounded-full bg-black/55 hover:bg-white/15 text-slate-300 hover:text-white border border-white/15 backdrop-blur-md transition-all"
              aria-label="Next featured movie"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
