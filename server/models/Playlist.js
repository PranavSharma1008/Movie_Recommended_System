import mongoose from 'mongoose';

const PlaylistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Please provide a playlist name'],
      trim: true,
      maxlength: [60, 'Playlist name cannot exceed 60 characters']
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters']
    },
    movieIds: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

PlaylistSchema.index({ userId: 1, name: 1 });

export const Playlist = mongoose.model('Playlist', PlaylistSchema);
