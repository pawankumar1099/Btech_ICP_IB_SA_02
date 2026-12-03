import mongoose from 'mongoose';

const chessGameSchema = new mongoose.Schema(
  {
    players: {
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
    },
    fen: {
      type: String,
      default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    },
    status: {
      type: String,
      enum: ['waiting', 'active', 'completed', 'abandoned'],
      default: 'waiting',
    },
    moveHistory: [
      {
        move: { type: String },
        fen: { type: String },
        timestamp: { type: Date, default: Date.now },
        analytics: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
    ],
    finalAnalytics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ranked: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  { timestamps: true }
);

chessGameSchema.index({ 'players.white': 1, 'players.black': 1 });

const ChessGame = mongoose.model('ChessGame', chessGameSchema);
export default ChessGame;
