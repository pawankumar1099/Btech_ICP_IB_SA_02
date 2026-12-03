import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sound: {
      type: Boolean,
      default: true,
    },
    boardColorName: {
      type: String,
      default: 'Classic Green',
    },
    lightSquareColor: {
      type: String,
      default: '#eeeed2',
    },
    darkSquareColor: {
      type: String,
      default: '#769656',
    },
    pieceType: {
      type: String,
      default: 'classic',
    },
  },
  { timestamps: true }
);

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
