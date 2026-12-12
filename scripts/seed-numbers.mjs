import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI?.trim();
if (!uri) {
  console.error("MONGODB_URI is not set");
  process.exit(1);
}

const number = "919876543210";
const reporters = Array.from({ length: 12 }, (_, index) => `demo${index + 1}@kavach.local`);
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });

try {
  await client.connect();
  const numbers = client.db("kavach").collection("reported_numbers");
  await numbers.updateOne(
    { number },
    {
      $addToSet: { reporters: { $each: reporters } },
      $set: { lastReportedAt: new Date() },
      $setOnInsert: { number, firstReportedAt: new Date() },
    },
    { upsert: true },
  );
  const doc = await numbers.findOne({ number }, { projection: { reporters: 1 } });
  console.log(`Demo number ${number} now has ${doc?.reporters?.length ?? 0} reports`);
} finally {
  await client.close();
}
