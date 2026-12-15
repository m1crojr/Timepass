// One query interface over two drivers:
//  - DATABASE_URL=postgres://...  -> node-postgres (Neon, Supabase, any Postgres) in production
//  - otherwise                     -> PGlite (Postgres compiled to WASM), on disk in dev, in memory in tests
import fs from "node:fs";
import path from "node:path";

export type Row = Record<string, any>;
export interface Db {
  query<T extends Row = Row>(text: string, params?: unknown[]): Promise<T[]>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

const g = globalThis as unknown as { __db?: Promise<Db> };

async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL ?? "";
  if (/^postgres(ql)?:\/\//.test(url)) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5, ssl: url.includes("sslmode=disable") || url.includes("localhost") ? undefined : { rejectUnauthorized: true } });
    const wrap = (c: { query: (t: string, p?: unknown[]) => Promise<{ rows: any[] }> }): Db => ({
      query: async (t, p) => (await c.query(t, p as unknown[])).rows,
      transaction: (fn) => fn(wrap(c)), // nested: same client
    });
    return {
      query: async (t, p) => (await pool.query(t, p as unknown[])).rows,
      async transaction(fn) {
        const c = await pool.connect();
        try { await c.query("begin"); const r = await fn(wrap(c)); await c.query("commit"); return r; }
        catch (e) { await c.query("rollback"); throw e; }
        finally { c.release(); }
      },
    };
  }
  if (process.env.VERCEL || process.env.REQUIRE_DATABASE_URL === "1") {
    throw new Error("DATABASE_URL is not set. Production must use a real Postgres database, never the local one.");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = url === "memory://" || process.env.NODE_ENV === "test" ? undefined : path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.PGLITE_DIR ?? ".data/pglite");
  if (dir) fs.mkdirSync(dir, { recursive: true });
  const pg = dir ? new PGlite(dir) : new PGlite();
  // PGlite is single-connection: serialise transactions so they don't interleave.
  let chain: Promise<unknown> = Promise.resolve();
  const inner = (t: { query: (s: string, p?: unknown[]) => Promise<{ rows: any[] }> }): Db => ({
    query: async (s, p) => (await t.query(s, p as unknown[])).rows, transaction: (fn) => fn(inner(t)),
  });
  return {
    query: async (s, p) => { await chain; return (await pg.query(s, p as unknown[])).rows as any[]; },
    transaction(fn) {
      const run = chain.then(() => pg.transaction((t) => fn(inner(t))));
      chain = run.catch(() => {});
      return run;
    },
  };
}

export async function db(): Promise<Db> {
  if (!g.__db) g.__db = createDb().then(async (d) => { await migrate(d); return d; });
  return g.__db;
}
/** Tests: fresh in-memory database. */
export async function resetDb(): Promise<Db> {
  if (process.env.NODE_ENV !== "test") throw new Error("resetDb is for tests only");
  g.__db = undefined;
  if (/^postgres/.test(process.env.DATABASE_URL ?? "")) {
    const raw = await createDb();
    await raw.query("drop schema public cascade"); await raw.query("create schema public");
    g.__db = migrate(raw).then(() => raw);
  }
  return db();
}

const MIGRATIONS = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "db/migrations");
export async function migrate(d: Db) {
  await d.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await d.query<{ name: string }>("select name from schema_migrations")).map((r) => r.name));
  for (const f of fs.readdirSync(MIGRATIONS).filter((x) => x.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS, f), "utf8").replace(/create table schema_migrations[^;]*;/, "");
    await d.transaction(async (tx) => {
      for (const stmt of splitSql(sql)) await tx.query(stmt);
      await tx.query("insert into schema_migrations (name) values ($1)", [f]);
    });
  }
}
/** Split on semicolons that end a statement, keeping $$-quoted function bodies intact. */
function splitSql(sql: string): string[] {
  const out: string[] = []; let cur = ""; let inDollar = false;
  for (const line of sql.split("\n")) {
    if (/^\s*--/.test(line)) continue;
    cur += line + "\n";
    if ((line.match(/\$\$/g) ?? []).length % 2 === 1) inDollar = !inDollar;
    if (!inDollar && /;\s*$/.test(line)) { out.push(cur.trim()); cur = ""; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
