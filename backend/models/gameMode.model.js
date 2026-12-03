import mongoose from 'mongoose';

const gameModeSchema = new mongoose.Schema(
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
      white: { type: [String], default: [] },
      black: { type: [String], default: [] },
    },
    playerColor: {
      type: String,
      enum: ['white', 'black'],
      default: 'white',
    },
    roomId: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const GameMode = mongoose.model('GameMode', gameModeSchema);
export default GameMode;
