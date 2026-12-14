// Dev/fake persistence: one JSON file. replica-backend swaps this for Postgres without changing lib/data/index.ts signatures.
import fs from "node:fs";
import path from "node:path";
import type { DB } from "./types";
import { seed } from "./seed";

const FILE = process.env.DATA_FILE ?? path.join(process.cwd(), ".data", "db.json");
let cache: DB | null = null;

export function load(): DB {
  if (cache) return cache;
  if (process.env.DATA_FILE === ":memory:") return (cache = seed());
  try { cache = JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ FILE, "utf8")); }
  catch { cache = seed(); save(cache!); }
  return cache!;
}
export function save(db: DB) {
  cache = db;
  if (process.env.DATA_FILE === ":memory:") return;
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(db));
  fs.renameSync(FILE + ".tmp", FILE);
}
/** Run a mutation all-or-nothing: work on a copy, save only if it succeeds. */
export function tx<T>(fn: (db: DB) => T): T {
  const copy: DB = structuredClone(load());
  const r = fn(copy);
  save(copy);
  return r;
}
export function resetStore(db?: DB) { cache = db ?? seed(); save(cache); }
