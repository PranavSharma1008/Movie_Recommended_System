import express from 'express';
import {
  getStreamInfo,
  streamVideo,
  getStreamCaptions,
  uploadMovieStream
} from '../controllers/streamController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadTrailerVideo } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/info/:id', getStreamInfo);
router.get('/video/:id', streamVideo);
router.get('/captions/:id', getStreamCaptions);
router.post('/upload/:id', protect, uploadTrailerVideo.single('video'), uploadMovieStream);

export default router;
