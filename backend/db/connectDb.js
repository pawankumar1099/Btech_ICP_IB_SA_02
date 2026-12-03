import mongoose from 'mongoose';

const connectDb = async () => {
  try {
    const uri = process.env.MONGODB_URL || 'mongodb://127.0.0.1:27017/chessnerds';
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDb;
