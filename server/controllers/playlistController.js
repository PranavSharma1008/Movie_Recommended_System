import { Playlist } from '../models/Playlist.js';

const formatPlaylist = (pl) => ({
  id: String(pl._id),
  name: pl.name,
  description: pl.description || '',
  movieIds: Array.isArray(pl.movieIds) ? pl.movieIds.map(String) : [],
  createdAt: pl.createdAt,
  updatedAt: pl.updatedAt
});

// @desc    Get all custom playlists for the authenticated user
// @route   GET /api/playlists
// @access  Private
export const getPlaylists = async (req, res, next) => {
  try {
    const playlists = await Playlist.find({ userId: req.user.id }).sort({ updatedAt: -1 });
    res.status(200).json({
      success: true,
      data: playlists.map(formatPlaylist)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new custom playlist (optionally with an initial movie)
// @route   POST /api/playlists
// @access  Private
export const createPlaylist = async (req, res, next) => {
  try {
    const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const initialMovieId = req.body.initialMovieId ? String(req.body.initialMovieId).trim() : '';

    if (!rawName) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a playlist name'
      });
    }

    const existing = await Playlist.findOne({
      userId: req.user.id,
      name: { $regex: new RegExp(`^${rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        error: `A playlist named "${existing.name}" already exists`
      });
    }

    const playlist = await Playlist.create({
      userId: req.user.id,
      name: rawName,
      description,
      movieIds: initialMovieId ? [initialMovieId] : []
    });

    res.status(201).json({
      success: true,
      data: formatPlaylist(playlist)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a custom playlist
// @route   DELETE /api/playlists/:id
// @access  Private
export const deletePlaylist = async (req, res, next) => {
  try {
    const playlist = await Playlist.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!playlist) {
      return res.status(404).json({
        success: false,
        error: 'Playlist not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Playlist deleted'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle a movie inside a custom playlist
// @route   POST /api/playlists/:id/toggle
// @access  Private
export const togglePlaylistMovie = async (req, res, next) => {
  try {
    const movieId = req.body.movieId ? String(req.body.movieId).trim() : '';
    if (!movieId) {
      return res.status(400).json({
        success: false,
        error: 'movieId is required'
      });
    }

    const playlist = await Playlist.findOne({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!playlist) {
      return res.status(404).json({
        success: false,
        error: 'Playlist not found'
      });
    }

    const exists = playlist.movieIds.includes(movieId);
    if (exists) {
      playlist.movieIds = playlist.movieIds.filter((id) => id !== movieId);
    } else {
      playlist.movieIds.push(movieId);
    }
    await playlist.save();

    res.status(200).json({
      success: true,
      added: !exists,
      data: formatPlaylist(playlist)
    });
  } catch (error) {
    next(error);
  }
};
