import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure Multer Disk Storage for User Avatars
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  }
});

// File validation filter: images only
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mime = allowedTypes.test(file.mimetype);

  if (ext && mime) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, JPG, PNG, WEBP, GIF) are allowed'));
  }
};

export const uploadAvatar = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter
});

// Configure Multer Disk Storage for Movie+ Trailer/Video Streams
const trailerDir = path.resolve(__dirname, '../media/trailers');
const trailerStorage = multer.diskStorage({
  destination(req, file, cb) {
    if (!fs.existsSync(trailerDir)) {
      fs.mkdirSync(trailerDir, { recursive: true });
    }
    cb(null, trailerDir);
  },
  filename(req, file, cb) {
    const safeId = String(req.params.id || 'video').replace(/[^a-zA-Z0-9_-]/g, '') || 'video';
    const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
    cb(null, `${safeId}${ext}`);
  }
});

const videoFilter = (req, file, cb) => {
  const allowedExts = /mp4|webm|mov|m4v/;
  const ext = allowedExts.test(path.extname(file.originalname).toLowerCase());
  const mime = /^video\/(mp4|webm|quicktime|x-m4v)$/i.test(file.mimetype);

  if (ext && mime) {
    return cb(null, true);
  }
  cb(new Error('Only video files (MP4, WebM, MOV) are allowed'));
};

export const uploadTrailerVideo = multer({
  storage: trailerStorage,
  limits: { fileSize: 150 * 1024 * 1024 }, // 150 MB max
  fileFilter: videoFilter
});
