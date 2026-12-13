import { randomBytes } from "node:crypto";
import { EvidencePack } from "./evidence";
import { dbConfigured, getDb } from "./db";

interface SlipDoc {
  _id: string;
  pack: EvidencePack;
  createdAt: Date;
}

export function newSlipId(): string {
  return randomBytes(9).toString("base64url");
}

export function validPack(value: unknown): value is EvidencePack {
  const pack = value as EvidencePack | null;
  return Boolean(
    pack &&
      typeof pack === "object" &&
      pack.app === "Kavach" &&
      pack.version === 1 &&
      pack.risk &&
      typeof pack.risk.score === "number" &&
      Array.isArray(pack.transcript) &&
      Array.isArray(pack.tactics),
  );
}

export async function saveSlip(pack: EvidencePack): Promise<string | null> {
  if (!dbConfigured()) return null;
  const db = await getDb();
  const id = newSlipId();
  await db.collection<SlipDoc>("slips").insertOne({ _id: id, pack, createdAt: new Date() });
  return id;
}

export async function loadSlip(id: string): Promise<EvidencePack | null> {
  if (!dbConfigured() || !/^[A-Za-z0-9_-]{8,32}$/.test(id)) return null;
  const db = await getDb();
  const doc = await db.collection<SlipDoc>("slips").findOne({ _id: id });
  return validPack(doc?.pack) ? doc.pack : null;
}
