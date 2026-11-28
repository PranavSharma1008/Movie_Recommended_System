import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Movie } from '../models/Movie.js';
import {
  DEFAULT_REEL_PATH,
  TRAILERS_DIR,
  buildMovieWebVtt,
  findMediaFile,
  generateMovieReelMp4,
  sanitizeMediaId
} from '../utils/videoGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIME_BY_EXT = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime'
};

const getFallbackMovies = () => {
  try {
    const seedPath = path.resolve(__dirname, '../data/moviesSeed.json');
    return JSON.parse(fs.readFileSync(seedPath, 'utf-8'));
  } catch {
    return [];
  }
};

const resolveMovieById = async (id) => {
  let movie = null;
  try {
    const numId = Number(id);
    if (!Number.isNaN(numId)) {
      movie = await Movie.findOne({ $or: [{ id: String(id) }, { tmdbId: numId }] }).lean();
    } else {
      movie = await Movie.findOne({ id: String(id) }).lean();
    }
  } catch {
    movie = null;
  }

  if (!movie) {
    const fallback = getFallbackMovies();
    movie = fallback.find((m) => String(m.id) === String(id) || String(m.tmdbId) === String(id)) || null;
  }
  return movie;
};

// @desc    Get streaming metadata & chapter markers for a movie
// @route   GET /api/stream/info/:id
// @access  Public
export const getStreamInfo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const safeId = sanitizeMediaId(id);
    if (!safeId) {
      return res.status(400).json({ success: false, error: 'Invalid movie id' });
    }

    const movie = await resolveMovieById(id);
    if (!movie) {
      return res.status(404).json({ success: false, error: `Movie '${id}' not found` });
    }

    const existing = findMediaFile(safeId);
    const sourceType = existing ? existing.sourceType : 'on-demand-reel';

    res.status(200).json({
      success: true,
      data: {
        movieId: movie.id,
        title: movie.title,
        streamUrl: `/api/stream/video/${safeId}`,
        captionsUrl: `/api/stream/captions/${safeId}.vtt`,
        sourceType,
        hasCustomUpload: existing?.sourceType === 'custom-upload',
        supportsRangeRequests: true,
        qualities: ['1080p Studio', '720p HD', '480p Saver'],
        chapters: [
          { time: 0, label: 'Opening Title' },
          { time: 3, label: 'Director & Cast' },
          { time: 6.5, label: 'Storyline Beat' },
          { time: 10, label: 'Feature Preview' }
        ],
        youtubeFallbackId: movie.trailerId || ''
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Stream movie preview/trailer MP4 with HTTP 206 byte-range support
// @route   GET /api/stream/video/:id
// @access  Public
export const streamVideo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const safeId = sanitizeMediaId(id);
    if (!safeId) {
      return res.status(400).json({ success: false, error: 'Invalid stream id' });
    }

    let media = findMediaFile(safeId);

    if (!media) {
      const movie = await resolveMovieById(id);
      if (movie) {
        const generatedPath = await generateMovieReelMp4(movie);
        if (generatedPath) {
          media = { filePath: generatedPath, sourceType: 'generated-reel', ext: '.mp4' };
        }
      }
    }

    if (!media) {
      if (!fs.existsSync(DEFAULT_REEL_PATH)) {
        return res.status(404).json({ success: false, error: 'Stream media not available' });
      }
      media = { filePath: DEFAULT_REEL_PATH, sourceType: 'cinema-fallback', ext: '.mp4' };
    }

    const { filePath, ext } = media;
    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const contentType = MIME_BY_EXT[ext] || 'video/mp4';
    const range = req.headers.range;

    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const requestedEnd = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 1024 * 1024 - 1, fileSize - 1);
      const end = Math.min(requestedEnd, fileSize - 1);

      if (Number.isNaN(start) || Number.isNaN(end) || start >= fileSize || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
        return res.end();
      }

      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType
      });

      const stream = fs.createReadStream(filePath, { start, end });
      stream.on('error', next);
      stream.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': contentType
      });
      const stream = fs.createReadStream(filePath);
      stream.on('error', next);
      stream.pipe(res);
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Serve dynamically generated WebVTT captions for a movie stream
// @route   GET /api/stream/captions/:id
// @access  Public
export const getStreamCaptions = async (req, res, next) => {
  try {
    const rawId = String(req.params.id || '').replace(/\.vtt$/i, '');
    const movie = await resolveMovieById(rawId);

    const vttContent = buildMovieWebVtt(movie || { title: 'Movie+ Feature Stream' });
    res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(vttContent);
  } catch (error) {
    next(error);
  }
};

// @desc    Upload a custom local MP4/WebM trailer for a movie to stream in-house
// @route   POST /api/stream/upload/:id
// @access  Private
export const uploadMovieStream = async (req, res, next) => {
  try {
    const safeId = sanitizeMediaId(req.params.id);
    if (!req.file || !safeId) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a valid MP4, WebM, or MOV video file'
      });
    }

    // Remove older custom uploads with different extensions for this movie ID
    const uploadedName = req.file.filename;
    if (fs.existsSync(TRAILERS_DIR)) {
      for (const file of fs.readdirSync(TRAILERS_DIR)) {
        if (file !== uploadedName && file.startsWith(`${safeId}.`)) {
          try {
            fs.unlinkSync(path.join(TRAILERS_DIR, file));
          } catch {
            // ignore cleanup errors
          }
        }
      }
    }

    const streamUrl = `/api/stream/video/${safeId}`;
    try {
      await Movie.findOneAndUpdate(
        { $or: [{ id: safeId }, ...(Number.isNaN(Number(safeId)) ? [] : [{ tmdbId: Number(safeId) }])] },
        { $set: { streamUrl } }
      );
    } catch {
      // Non-fatal if DB is offline
    }

    res.status(200).json({
      success: true,
      message: 'Video uploaded to Movie+ Streaming Server!',
      streamUrl,
      sourceType: 'custom-upload'
    });
  } catch (error) {
    next(error);
  }
};
