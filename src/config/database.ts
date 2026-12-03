import { MongoClient, ObjectId } from "mongodb";
import { env } from "./env.js";

const client = new MongoClient(env.mongoUrl, {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 10000,
});

let connectPromise: Promise<void> | null = null;

export async function connectDatabase(): Promise<void> {
  if (!connectPromise) {
    connectPromise = client.connect().then(async () => {
      const db = client.db(env.mongoDbName);
      await Promise.all([
        db.collection("events").createIndex({ eventDate: 1 }),
        db.collection("events").createIndex({ createdByUserId: 1, createdAt: -1 }),
        db.collection("event_participants").createIndex(
          { eventId: 1, userId: 1 },
          { unique: true, name: "unique_event_participant" },
        ),
        db.collection("event_participants").createIndex({ userId: 1, joinedAt: -1 }),
      ]);
    }).catch((error) => {
      connectPromise = null;
      throw error;
    });
  }
  await connectPromise;
}

export function getDatabase() {
  return client.db(env.mongoDbName);
}

export { ObjectId };
