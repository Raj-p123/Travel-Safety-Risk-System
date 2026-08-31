const mongoose = require('mongoose');

const connectDB = async () => {
  const primaryUri =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/travelSafetyDB';
  const fallbackLocalUri = 'mongodb://127.0.0.1:27017/travelSafetyDB';

  try {
    await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 6000
    });
    console.log(
      `MongoDB Connected Successfully to database: ${mongoose.connection.db?.databaseName || 'travelSafetyDB'}`
    );
  } catch (error) {
    if (process.env.NODE_ENV !== 'production' && primaryUri !== fallbackLocalUri) {
      console.warn(
        `[SafeRoute DB] Primary MongoDB connection notice: ${error.message}. Connecting to local travelSafetyDB fallback...`
      );
      try {
        await mongoose.connect(fallbackLocalUri, {
          serverSelectionTimeoutMS: 4000
        });
        console.log(
          `MongoDB Connected Successfully to database: ${mongoose.connection.db?.databaseName || 'travelSafetyDB'}`
        );
        return;
      } catch (fallbackError) {
        console.error(`Local MongoDB Fallback Error: ${fallbackError.message}`);
      }
    }

    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
