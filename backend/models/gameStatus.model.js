import mongoose from 'mongoose';

const gameStatusSchema = new mongoose.Schema(
  {
    white: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    black: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    board: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },
    turn: {
      type: String,
      default: 'white',
    },
    notation: {
      type: [String],
      default: [],
    },
    playerColor: {
      type: String,
      enum: ['white', 'black'],
      required: true,
    },
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    history: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

gameStatusSchema.index({ roomId: 1, playerColor: 1 }, { unique: true });

const GameStatus = mongoose.model('GameStatus', gameStatusSchema);
export default GameStatus;
