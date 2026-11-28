import React, { useEffect } from 'react';
import { X, Star, Clock, Calendar, Bookmark, BookmarkCheck, Tv } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMovies } from '../context/MovieContext';
import { StreamPlayer } from './StreamPlayer';

export const TrailerModal = () => {
  const { activeTrailerMovie, closeTrailer, openSaveToPlaylist, isInAnyPlaylist } = useMovies();
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeTrailer();
    };
    if (activeTrailerMovie) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [activeTrailerMovie, closeTrailer]);

  if (!activeTrailerMovie) return null;

  const isSaved = isInAnyPlaylist(activeTrailerMovie.id);

  const handleOpenTheater = () => {
    const targetId = activeTrailerMovie.id;
    closeTrailer();
    navigate(`/watch/${targetId}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      {/* Backdrop click dismiss */}
      <div className="absolute inset-0" onClick={closeTrailer} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trailer-modal-title"
        className="relative w-full max-w-4xl glass-panel rounded-2xl overflow-hidden shadow-theater z-10 flex flex-col max-h-[92vh]"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-cinema-950/90">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cinema-accent/15 border border-cinema-accent/30 text-[10px] font-bold uppercase tracking-wider text-cinema-accent shrink-0">
              <Tv className="w-3 h-3" />
              Movie+ Stream
            </span>
            <h3 id="trailer-modal-title" className="font-bold text-white text-sm md:text-base truncate">
              {activeTrailerMovie.title}
            </h3>
          </div>
          <button
            onClick={closeTrailer}
            className="p-1.5 rounded-lg bg-white/5 text-slate-300 hover:text-white hover:bg-white/15 transition-colors"
            aria-label="Close stream player"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* In-House Movie+ Range-Streaming Player */}
        <StreamPlayer
          movie={activeTrailerMovie}
          compact={true}
          autoPlay={true}
          onOpenTheater={handleOpenTheater}
        />

        {/* Info & Metadata Footer */}
        <div className="p-5 overflow-y-auto bg-cinema-950/95 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-t border-white/10">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm text-slate-300 tabular-nums">
              <span className="flex items-center text-cinema-gold font-bold">
                <Star className="w-4 h-4 fill-cinema-gold mr-1" />
                {activeTrailerMovie.rating}
              </span>
              <span>•</span>
              <span className="flex items-center">
                <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                {activeTrailerMovie.year}
              </span>
              <span>•</span>
              <span className="flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
                {activeTrailerMovie.runtime}
              </span>
              <span>•</span>
              <span className="px-2 py-0.5 rounded bg-white/5 text-xs border border-white/10 text-slate-300">
                {activeTrailerMovie.genres?.slice(0, 2).join(' / ')}
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-300 line-clamp-2">
              {activeTrailerMovie.description}
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0">
            <button
              onClick={handleOpenTheater}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm bg-cinema-accent hover:bg-cinema-accentHover text-white shadow-glow-red transition-all w-full md:w-auto"
            >
              <Tv className="w-4 h-4" />
              Full Theater
            </button>

            <button
              onClick={() => openSaveToPlaylist(activeTrailerMovie)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all w-full md:w-auto ${
                isSaved
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                  : 'bg-white text-slate-900 hover:bg-slate-200'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-4 h-4 text-emerald-400" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" />
                  Save / Playlist
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
