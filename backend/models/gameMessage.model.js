import mongoose from 'mongoose';

const gameMessageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    messageType: {
      type: String,
      enum: ['text', 'image'],
      default: 'text',
    },
  },
  { timestamps: true }
);

const GameMessage = mongoose.model('GameMessage', gameMessageSchema);
export default GameMessage;
