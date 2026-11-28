import express from 'express';
import {
  getPlaylists,
  createPlaylist,
  deletePlaylist,
  togglePlaylistMovie
} from '../controllers/playlistController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getPlaylists);
router.post('/', createPlaylist);
router.delete('/:id', deletePlaylist);
router.post('/:id/toggle', togglePlaylistMovie);

export default router;
