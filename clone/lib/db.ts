import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

let instance: Database.Database | null = null;
let instancePath: string | null = null;

export function resolveDbPath(): string {
  const custom = process.env.DATABASE_PATH?.trim();
  if (custom) {
    return custom === ":memory:" ? ":memory:" : path.resolve(process.cwd(), custom);
  }
  return path.join(process.cwd(), "data", "workspace.db");
}

function resolveMigrationsDir(): string {
  const direct = path.join(process.cwd(), "migrations");
  if (fs.existsSync(direct)) return direct;
  const nested = path.join(process.cwd(), "clone", "migrations");
  if (fs.existsSync(nested)) return nested;
  throw new Error("Could not locate SQL migrations directory.");
}

export function runMigrations(db: Database.Database): void {
  db.exec(`
    create table if not exists _migrations (
      name       text primary key,
      applied_at integer not null default (unixepoch())
    );
  `);
  const dir = resolveMigrationsDir();
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const applied = new Set(
    (db.prepare("select name from _migrations").all() as Array<{ name: string }>).map(
      (r) => r.name
    )
  );

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    const tx = db.transaction(() => {
      db.exec(sql);
      db.prepare("insert into _migrations (name) values (?)").run(file);
    });
    tx();
  }
}

export function recoverInterruptedRuns(db: Database.Database): number {
  const res = db
    .prepare(
      `update agent_runs
          set status = 'failed',
              finished_at = unixepoch(),
              error = 'Interrupted by server restart'
        where status = 'running'`
    )
    .run();
  return res.changes;
}

export function getDb(): Database.Database {
  const target = resolveDbPath();
  if (instance && instancePath === target) {
    return instance;
  }
  if (instance) {
    instance.close();
    instance = null;
  }
  if (target !== ":memory:") {
    fs.mkdirSync(path.dirname(target), { recursive: true });
  }
  const db = new Database(target);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  runMigrations(db);
  recoverInterruptedRuns(db);

  instance = db;
  instancePath = target;
  return db;
}

export function resetDbForTests(customPath = ":memory:"): Database.Database {
  if (instance) {
    instance.close();
    instance = null;
    instancePath = null;
  }
  process.env.DATABASE_PATH = customPath;
  return getDb();
}
