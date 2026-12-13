import { Db, MongoClient } from "mongodb";

const DB_NAME = "kavach";

interface MongoState {
  connection?: Promise<MongoClient>;
  indexes?: Promise<void>;
}

const globalForMongo = globalThis as unknown as { kavachMongo?: MongoState };

function state(): MongoState {
  globalForMongo.kavachMongo ??= {};
  return globalForMongo.kavachMongo;
}

export function dbConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

async function connect(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  return client;
}

async function ensureIndexes(db: Db): Promise<void> {
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ jti: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("reported_numbers").createIndex({ number: 1 }, { unique: true }),
    db.collection("slips").createIndex({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 }),
  ]);
}

export async function getDb(): Promise<Db> {
  const current = state();
  if (!current.connection) {
    current.connection = connect().catch((error) => {
      current.connection = undefined;
      throw error;
    });
  }
  const client = await current.connection;
  const db = client.db(DB_NAME);
  if (!current.indexes) {
    current.indexes = ensureIndexes(db).catch((error) => {
      current.indexes = undefined;
      throw error;
    });
  }
  await current.indexes;
  return db;
}
