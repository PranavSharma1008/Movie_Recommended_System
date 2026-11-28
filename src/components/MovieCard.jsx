import React from 'react';
import { Star, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMovies } from '../context/MovieContext';
import { MoviePoster } from './MoviePoster';

export const MovieCard = ({ movie, showMatchScore = false, matchScore, matchReason }) => {
  const navigate = useNavigate();
  const { isWatched } = useMovies();

  if (!movie) return null;

  const watchedStatus = isWatched(movie.id);

  return (
    <div
      onClick={() => navigate(`/movie/${movie.id}`)}
      className="group relative rounded-2xl overflow-hidden surface-card hover:border-white/25 transition-all duration-300 hover:shadow-2xl hover:shadow-black/80 hover:-translate-y-1.5 flex flex-col h-full cursor-pointer"
    >
      {/* Clean Poster Media Box (No intrusive hover button clutter) */}
      <div className="cinema-dark-surface relative aspect-[2/3] w-full overflow-hidden bg-cinema-950">
        <MoviePoster
          src={movie.poster}
          alt={movie.title}
          title={movie.title}
          genres={movie.genres}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Top Floating Badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none z-10">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/75 backdrop-blur-md border border-white/10 text-[11px] font-bold text-cinema-gold tabular-nums">
            <Star className="w-3 h-3 fill-cinema-gold" />
            <span>{movie.rating}</span>
          </div>

          {showMatchScore && (
            <div className="px-2 py-0.5 rounded-lg bg-cinema-accent/95 backdrop-blur-md text-[10px] font-bold text-white shadow-md tabular-nums">
              {matchScore || movie.matchPercentage || 92}% Match
            </div>
          )}

          {watchedStatus && !showMatchScore && (
            <div className="px-2 py-0.5 rounded-lg bg-emerald-500/90 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-white shadow-md flex items-center gap-1">
              <Check className="w-3 h-3" /> Watched
            </div>
          )}
        </div>

        {/* Subtle Bottom Vignette on Hover */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      {/* Card Info Details */}
      <div className="p-3.5 flex flex-col justify-between flex-1">
        <div>
          <h3
            className="font-bold text-white text-sm group-hover:text-cinema-cyan transition-colors truncate"
            title={movie.title}
          >
            {movie.title}
          </h3>

          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
            <span>{movie.year}</span>
            <span className="text-slate-600">•</span>
            <span className="truncate max-w-[105px]">{movie.genres?.[0]}</span>
            <span className="text-slate-600">•</span>
            <span>{movie.runtime}</span>
          </div>

          {matchReason && (
            <p className="text-[11px] text-cyan-300/90 line-clamp-1 mt-1.5 font-medium">
              ✦ {matchReason}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
