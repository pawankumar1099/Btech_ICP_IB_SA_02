import mongoose from 'mongoose';

const challengeSchema = new mongoose.Schema(
  {
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    guest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hostInfo: {
      username: String,
      elo: Number,
      profileImg: String,
    },
    guestInfo: {
      username: String,
      elo: Number,
      profileImg: String,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'started', 'expired'],
      default: 'pending',
    },
    guestReady: {
      type: Boolean,
      default: false,
    },
    timeControl: {
      type: Number,
      default: 600,
    },
    color: {
      type: String,
      enum: ['random', 'white', 'black'],
      default: 'random',
    },
    mode: {
      type: String,
      enum: ['rated', 'casual'],
      default: 'rated',
    },
    roomId: {
      type: String,
      default: '',
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Challenge = mongoose.model('Challenge', challengeSchema);
export default Challenge;
