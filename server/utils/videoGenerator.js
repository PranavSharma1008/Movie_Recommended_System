import fs from 'fs';
import path from 'path';
import http from 'http';
import https from 'https';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { logger } from '../config/logger.js';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const MEDIA_ROOT = path.resolve(__dirname, '../media');
export const TRAILERS_DIR = path.join(MEDIA_ROOT, 'trailers');
export const GENERATED_DIR = path.join(MEDIA_ROOT, 'generated');
export const DEFAULT_REEL_PATH = path.join(MEDIA_ROOT, 'cinema-reel.mp4');

const VIDEO_EXTS = ['.mp4', '.webm', '.mov', '.m4v'];
const inFlightGenerations = new Map();

export const sanitizeMediaId = (id) => {
  return String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
};

export const ensureMediaDirs = () => {
  for (const dir of [MEDIA_ROOT, TRAILERS_DIR, GENERATED_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
};

/**
 * Look up an existing uploaded trailer or cached generated MP4 for a movie ID.
 */
export const findMediaFile = (safeId) => {
  if (!safeId) return null;

  for (const ext of VIDEO_EXTS) {
    const customPath = path.join(TRAILERS_DIR, `${safeId}${ext}`);
    if (fs.existsSync(customPath)) {
      return { filePath: customPath, sourceType: 'custom-upload', ext };
    }
  }

  const generatedPath = path.join(GENERATED_DIR, `${safeId}.mp4`);
  if (fs.existsSync(generatedPath)) {
    return { filePath: generatedPath, sourceType: 'generated-reel', ext: '.mp4' };
  }

  return null;
};

const downloadImageToFile = (rawUrl, destPath, redirects = 0) => {
  return new Promise((resolve) => {
    if (!rawUrl || redirects > 3) return resolve(false);

    // Prefer w780 over original for fast reel generation
    const fastUrl = rawUrl.replace('/t/p/original/', '/t/p/w780/');
    let client;
    try {
      const parsed = new URL(fastUrl);
      client = parsed.protocol === 'http:' ? http : https;
    } catch {
      return resolve(false);
    }

    const req = client.get(
      fastUrl,
      {
        timeout: 4500,
        headers: { 'User-Agent': 'MoviePlus-StreamEngine/1.0' }
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return downloadImageToFile(res.headers.location, destPath, redirects + 1).then(resolve);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(false);
        }
        const fileStream = fs.createWriteStream(destPath);
        res.pipe(fileStream);
        fileStream.on('finish', () => fileStream.close(() => resolve(true)));
        fileStream.on('error', () => resolve(false));
      }
    );

    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
};

/**
 * Synthesizes and caches a 12-second 720p HD Ken-Burns cinema teaser MP4 from the movie's backdrop.
 * Falls back cleanly to null if ffmpeg or network is unavailable.
 */
export const generateMovieReelMp4 = async (movie) => {
  if (!movie || process.env.NODE_ENV === 'test') return null;
  const safeId = sanitizeMediaId(movie.id || movie.tmdbId);
  if (!safeId) return null;

  ensureMediaDirs();
  const outputPath = path.join(GENERATED_DIR, `${safeId}.mp4`);
  if (fs.existsSync(outputPath)) return outputPath;

  if (inFlightGenerations.has(safeId)) {
    return inFlightGenerations.get(safeId);
  }

  const generationPromise = (async () => {
    const tmpImgPath = path.join(GENERATED_DIR, `${safeId}.tmp.jpg`);
    const tmpVideoPath = path.join(GENERATED_DIR, `${safeId}.tmp.mp4`);

    try {
      const sourceUrl = movie.backdrop || movie.poster;
      const downloaded = await downloadImageToFile(sourceUrl, tmpImgPath);
      if (!downloaded || !fs.existsSync(tmpImgPath) || fs.statSync(tmpImgPath).size < 1024) {
        return null;
      }

      // 12s 720p smooth Ken-Burns zoom + cinema letterbox + ambient audio chord
      const vf = [
        'scale=1280:720:force_original_aspect_ratio=increase',
        'crop=1280:720',
        "zoompan=z='min(zoom+0.0007,1.16)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=288:s=1280x720:fps=24",
        'vignette=PI/4',
        'drawbox=x=0:y=0:w=1280:h=56:color=black@0.85:t=fill',
        'drawbox=x=0:y=664:w=1280:h=56:color=black@0.85:t=fill',
        'fade=t=in:st=0:d=0.7',
        'fade=t=out:st=11.0:d=1.0'
      ].join(',');

      await execFileAsync(
        'ffmpeg',
        [
          '-y',
          '-loop', '1',
          '-i', tmpImgPath,
          '-f', 'lavfi',
          '-i', 'sine=frequency=130.81:sample_rate=44100:duration=12',
          '-vf', vf,
          '-af', 'volume=0.04,afade=t=in:st=0:d=1.2,afade=t=out:st=10.5:d=1.5',
          '-t', '12',
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-crf', '26',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'aac',
          '-b:a', '64k',
          '-movflags', '+faststart',
          tmpVideoPath
        ],
        { timeout: 25000 }
      );

      if (fs.existsSync(tmpVideoPath) && fs.statSync(tmpVideoPath).size > 0) {
        fs.renameSync(tmpVideoPath, outputPath);
        return outputPath;
      }
      return null;
    } catch (err) {
      logger.warn(`Stream reel generation fallback for ${safeId}: ${err.message}`);
      return null;
    } finally {
      for (const temp of [tmpImgPath, tmpVideoPath]) {
        try {
          if (fs.existsSync(temp)) fs.unlinkSync(temp);
        } catch {
          // ignore cleanup failures
        }
      }
      inFlightGenerations.delete(safeId);
    }
  })();

  inFlightGenerations.set(safeId, generationPromise);
  return generationPromise;
};

/**
 * Generates timed WebVTT captions directly from movie metadata so every title has CC support.
 */
export const buildMovieWebVtt = (movie) => {
  const title = movie?.title || 'Movie+ Feature';
  const year = movie?.year || '';
  const rating = movie?.rating ? `★ ${movie.rating}/10` : '';
  const director = movie?.director ? `Directed by ${movie.director}` : 'Movie+ Original Stream';
  const tagline = movie?.tagline || `${movie?.genres?.slice(0, 3).join(' • ') || 'Cinema Showcase'}`;
  const castNames = (movie?.cast || []).slice(0, 3).map((c) => c.name).filter(Boolean).join(', ');
  const desc = (movie?.description || 'Experience curated cinema on Movie+ Stream.').trim();
  const shortDesc = desc.length > 140 ? `${desc.slice(0, 137)}...` : desc;

  return [
    'WEBVTT',
    '',
    '1',
    '00:00.200 --> 00:03.200',
    `${title} ${year ? `(${year})` : ''} ${rating}`.trim(),
    tagline,
    '',
    '2',
    '00:03.200 --> 00:06.500',
    director,
    castNames ? `Starring: ${castNames}` : '',
    '',
    '3',
    '00:06.500 --> 00:10.500',
    shortDesc,
    '',
    '4',
    '00:10.500 --> 00:12.000',
    'Streaming on Movie+ Native Theater',
    ''
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
};
