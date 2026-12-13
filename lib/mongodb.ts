import { MongoClient, Db } from 'mongodb';
import mongoose from 'mongoose';

const globalForMongo = globalThis as unknown as {
  mongoClientPromise?: Promise<MongoClient>;
  mongoDbName?: string;
  mongoosePromise?: Promise<typeof mongoose>;
};

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}

export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('DATABASE_NOT_CONFIGURED: MONGODB_URI is missing.');
  }

  if (!globalForMongo.mongoClientPromise) {
    const client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });
    globalForMongo.mongoClientPromise = client.connect().catch((err) => {
      globalForMongo.mongoClientPromise = undefined;
      throw err;
    });
  }

  const client = await globalForMongo.mongoClientPromise;
  const dbName = process.env.MONGODB_DB_NAME?.trim() || 'MessagePool';
  const db = client.db(dbName);
  return { client, db };
}

export async function connectMongoose(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error('DATABASE_NOT_CONFIGURED: MONGODB_URI is missing.');
  }

  if (mongoose.connections[0]?.readyState === 1) {
    return mongoose;
  }

  if (!globalForMongo.mongoosePromise) {
    globalForMongo.mongoosePromise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err) => {
        globalForMongo.mongoosePromise = undefined;
        throw err;
      });
  }

  return globalForMongo.mongoosePromise;
}
