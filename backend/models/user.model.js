import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 30,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    profileImg: {
      type: String,
      default: '',
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true,
    },
    elo: {
      type: Number,
      default: 400,
      min: 100,
    },
    rapid: {
      win: { type: Number, default: 0 },
      loss: { type: Number, default: 0 },
      draw: { type: Number, default: 0 },
    },
    vsAI: {
      win: { type: Number, default: 0 },
      loss: { type: Number, default: 0 },
      draw: { type: Number, default: 0 },
    },
    friends: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
export default User;
