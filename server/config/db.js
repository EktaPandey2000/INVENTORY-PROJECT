import mongoose from 'mongoose';

// Cache the connection so serverless invocations (Vercel) reuse it
let cached = global._mongoose;
if (!cached) cached = global._mongoose = { conn: null, promise: null };

const connectDB = async () => {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/inventory_expiry', {
        serverSelectionTimeoutMS: 10000,
      })
      .then((m) => {
        console.log(`✅ MongoDB: ${m.connection.host}`);
        return m;
      });
  }
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    console.error('❌ DB error', err.message);
    throw err;
  }
  return cached.conn;
};
export default connectDB;
