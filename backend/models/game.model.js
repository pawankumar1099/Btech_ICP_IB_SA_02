import mongoose from 'mongoose';

const gameSchema = new mongoose.Schema(
  {
    white: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    black: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isAiGame: {
      type: Boolean,
      default: false,
    },
    aiLevel: {
      type: Number,
      default: null,
    },
    won: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    board: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },
    turn: {
      type: String,
      enum: ['white', 'black', 'w', 'b'],
      default: 'white',
    },
    moves: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    notation: {
      type: [String],
      default: [],
    },
    maxTime: {
      type: Number,
      default: 600,
    },
    whiteRatingBefore: { type: Number, default: 400 },
    whiteRatingAfter: { type: Number, default: 400 },
    blackRatingBefore: { type: Number, default: 400 },
    blackRatingAfter: { type: Number, default: 400 },
    whiteUsername: { type: String, default: '' },
    blackUsername: { type: String, default: '' },
    resultType: {
      type: String,
      enum: ['checkmate', 'resign', 'draw', 'timeout'],
      required: true,
    },
  },
  { timestamps: true }
);

const Games = mongoose.model('Games', gameSchema);
export default Games;
