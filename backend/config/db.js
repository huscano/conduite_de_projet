import mongoose from "mongoose";

const connectDB = async (uri = process.env.MONGO_URI) => {
  if (mongoose.connection.readyState === 1) return;

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection error:", error);
    throw error;
  }
};



export default connectDB;
