const mongoose = require('mongoose');

let memoryServerInstance = null;
let dbMode = 'uninitialized';

const getDbMode = () => dbMode;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  const forceMemory = String(process.env.USE_MEMORY_DB || '').toLowerCase() === 'true';

  if (!forceMemory && uri) {
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });
      dbMode = uri.includes('mongodb+srv') ? 'atlas' : 'mongodb';
      console.log(`[DB] Connected to MongoDB (${dbMode}): ${mongoose.connection.host}`);
      return { mode: dbMode, isMemory: false };
    } catch (err) {
      if (process.env.NODE_ENV === 'production') {
        console.error('[DB] Production MongoDB connection failed:', err.message);
        throw err;
      }
      console.warn(
        `[DB] Could not connect to MONGODB_URI (${err.message}). Falling back to in-memory MongoDB for local development...`
      );
    }
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI must be configured in production mode.');
  }

  // Development fallback using mongodb-memory-server (never used in production)
  let MongoMemoryServer;
  try {
    ({ MongoMemoryServer } = require('mongodb-memory-server'));
  } catch (requireErr) {
    throw new Error(
      'MongoDB is unavailable and mongodb-memory-server is not installed. ' +
        'Start MongoDB or set MONGODB_URI in server/.env.'
    );
  }

  memoryServerInstance = await MongoMemoryServer.create({
    instance: { dbName: 'capacity_connect' },
  });
  const memoryUri = memoryServerInstance.getUri();
  await mongoose.connect(memoryUri);
  dbMode = 'memory-dev-fallback';
  console.log(
    '[DB] Running with IN-MEMORY MongoDB development fallback (data resets on restart).'
  );
  console.log('[DB] Set MONGODB_URI in server/.env for persistent MongoDB / Atlas storage.');
  return { mode: dbMode, isMemory: true };
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
};

module.exports = { connectDB, disconnectDB, getDbMode };
