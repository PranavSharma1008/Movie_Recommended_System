import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Bookmark,
  Check,
  ListVideo,
  FolderPlus
} from 'lucide-react';
import { useMovies } from '../context/MovieContext';
import { MoviePoster } from './MoviePoster';

export const PlaylistModal = () => {
  const {
    activePlaylistMovie,
    closeSaveToPlaylist,
    isInWatchlist,
    toggleWatchlist,
    playlists,
    toggleMovieInPlaylist,
    createPlaylist
  } = useMovies();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!activePlaylistMovie) {
      setShowCreateForm(false);
      setNewName('');
      setNewDescription('');
      return;
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') closeSaveToPlaylist();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activePlaylistMovie, closeSaveToPlaylist]);

  if (!activePlaylistMovie) return null;

  const movieId = String(activePlaylistMovie.id);
  const savedInWatchlist = isInWatchlist(movieId);

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newName.trim() || isCreating) return;
    setIsCreating(true);
    const created = await createPlaylist(newName, newDescription, movieId);
    setIsCreating(false);
    if (created) {
      setNewName('');
      setNewDescription('');
      setShowCreateForm(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={closeSaveToPlaylist} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-playlist-title"
        className="relative w-full max-w-sm rounded-2xl glass-panel border border-white/15 shadow-2xl overflow-hidden z-10"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <ListVideo className="w-4 h-4 text-cinema-accent shrink-0" />
            <h3 id="save-playlist-title" className="font-bold text-sm text-white truncate">
              Save movie to...
            </h3>
          </div>
          <button
            onClick={closeSaveToPlaylist}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close save to playlist dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Movie Preview Strip */}
        <div className="px-5 py-3 bg-white/[0.03] border-b border-white/10 flex items-center gap-3">
          <div className="w-9 aspect-[2/3] rounded-md overflow-hidden shrink-0">
            <MoviePoster
              src={activePlaylistMovie.poster}
              alt={activePlaylistMovie.title}
              title={activePlaylistMovie.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{activePlaylistMovie.title}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {activePlaylistMovie.year} • {activePlaylistMovie.genres?.[0]}
            </p>
          </div>
        </div>

        {/* Checklist: Watchlist + Custom Playlists */}
        <div className="p-3 max-h-64 overflow-y-auto space-y-1">
          {/* Default Watchlist Row */}
          <button
            type="button"
            onClick={() => toggleWatchlist(movieId)}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.06] transition-colors text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                  savedInWatchlist
                    ? 'bg-cinema-accent border-cinema-accent text-white'
                    : 'border-slate-500 bg-transparent'
                }`}
              >
                {savedInWatchlist && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Bookmark className="w-3.5 h-3.5 text-cinema-accent" />
                  My Watchlist
                </p>
                <p className="text-[10px] text-slate-400">Default saved queue</p>
              </div>
            </div>
          </button>

          {/* Custom Playlists */}
          {(playlists || []).map((pl) => {
            const inList = (pl.movieIds || []).some((id) => String(id) === movieId);
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => toggleMovieInPlaylist(pl.id, movieId)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.06] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                      inList
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-500 bg-transparent'
                    }`}
                  >
                    {inList && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{pl.name}</p>
                    <p className="text-[10px] text-slate-400 tabular-nums">
                      {(pl.movieIds || []).length}{' '}
                      {(pl.movieIds || []).length === 1 ? 'movie' : 'movies'}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Inline Create New Playlist Section (YouTube-style) */}
        <div className="border-t border-white/10 p-3.5 bg-white/[0.02]">
          {!showCreateForm ? (
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-white transition-all"
            >
              <Plus className="w-4 h-4 text-cinema-accent" />
              Create new playlist
            </button>
          ) : (
            <form onSubmit={handleCreatePlaylist} className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Playlist Name
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  maxLength={60}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Weekend Sci-Fi, Classics..."
                  className="w-full px-3 py-2 rounded-xl bg-cinema-900/60 border border-cinema-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cinema-accent"
                />
              </div>

              <div>
                <input
                  type="text"
                  maxLength={200}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Optional description..."
                  className="w-full px-3 py-2 rounded-xl bg-cinema-900/60 border border-cinema-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cinema-accent"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newName.trim() || isCreating}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cinema-accent hover:bg-cinema-accentHover text-white text-xs font-bold disabled:opacity-50"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Create & Save
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
