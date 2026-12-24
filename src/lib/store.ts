import { MongoClient, type Db } from "mongodb";

type Doc = { _id: string };
type Filter = Record<string, unknown>;
interface FindOptions {
  sort?: Record<string, 1 | -1>;
  limit?: number;
}

// The few database operations the app needs. Atlas runs them in production,
// and a memory version runs them in tests and first-time local setup.
export interface Collection<T extends Doc> {
  find(filter?: Filter, options?: FindOptions): Promise<T[]>;
  findOne(filter: Filter): Promise<T | null>;
  insert(doc: T): Promise<void>;
  /** Returns how many documents matched, so callers can detect a lost race. */
  update(filter: Filter, set: Partial<T>): Promise<number>;
  increment(id: string, field: string, onCreate: Record<string, unknown>): Promise<number>;
  remove(filter: Filter): Promise<number>;
}

export class DuplicateError extends Error {}

const UNIQUE: Record<string, string[][]> = {
  users: [["email"]],
  patrols: [["code"]],
  groups: [["key"]],
};
const INDEXES: Record<string, string[]> = {
  users: ["patrolId", "wants"],
  patrols: ["groupId"],
  groups: ["cityKey"],
  adventures: ["patrolId"],
  activities: ["patrolId", "published"],
  facts: ["activityId", "userId"],
  reflections: ["userId", "activityId", "patrolId"],
  feedback: ["askerId", "responderId"],
  usage: ["userId"],
  reactions: ["activityId", "userId", "patrolId"],
  sparks: ["userId"],
};

function matches(doc: Record<string, unknown>, filter: Filter): boolean {
  return Object.entries(filter).every(([key, want]) => {
    const have = doc[key] ?? null;
    if (want !== null && typeof want === "object") {
      const op = want as { $in?: unknown[]; $ne?: unknown };
      if (op.$in) return op.$in.includes(have);
      if ("$ne" in op) return have !== (op.$ne ?? null);
      throw new Error(`Unsupported filter on ${key}`);
    }
    return have === (want ?? null);
  });
}

function memoryCollection<T extends Doc>(name: string, rows: Map<string, T>): Collection<T> {
  const list = (f: Filter) => [...rows.values()].filter((r) => matches(r as Record<string, unknown>, f));
  return {
    async find(filter = {}, { sort, limit } = {}) {
      const out = list(filter);
      if (sort) {
        const [[key, dir]] = Object.entries(sort);
        const v = (r: T) => String((r as Record<string, unknown>)[key] ?? "");
        out.sort((a, b) => (v(a) < v(b) ? -dir : v(a) > v(b) ? dir : 0));
      }
      return structuredClone(limit ? out.slice(0, limit) : out);
    },
    async findOne(filter) {
      const row = list(filter)[0];
      return row ? structuredClone(row) : null;
    },
    async insert(doc) {
      const clash = (UNIQUE[name] ?? []).some((keys) =>
        list(Object.fromEntries(keys.map((k) => [k, (doc as Record<string, unknown>)[k]]))).length > 0);
      if (clash || rows.has(doc._id)) throw new DuplicateError(name);
      rows.set(doc._id, structuredClone(doc));
    },
    async update(filter, set) {
      const found = list(filter);
      for (const row of found) rows.set(row._id, { ...row, ...structuredClone(set) });
      return found.length;
    },
    async increment(id, field, onCreate) {
      const row = (rows.get(id) ?? { _id: id, ...onCreate, [field]: 0 }) as Record<string, unknown>;
      row[field] = Number(row[field] ?? 0) + 1;
      rows.set(id, row as unknown as T);
      return row[field] as number;
    },
    async remove(filter) {
      const found = list(filter);
      for (const row of found) rows.delete(row._id);
      return found.length;
    },
  };
}

function mongoCollection<T extends Doc>(name: string, db: () => Promise<Db>): Collection<T> {
  // String ids are used everywhere, so the driver's ObjectId typing is widened here once.
  const col = async () => (await db()).collection<Record<string, unknown> & Doc>(name);
  return {
    async find(filter = {}, { sort, limit } = {}) {
      let cursor = (await col()).find(filter as never);
      if (sort) cursor = cursor.sort(sort);
      if (limit) cursor = cursor.limit(limit);
      return (await cursor.toArray()) as unknown as T[];
    },
    async findOne(filter) {
      return (await (await col()).findOne(filter as never)) as unknown as T | null;
    },
    async insert(doc) {
      try {
        const c = await col();
        await shared.indexes;
        await c.insertOne(doc as never);
      } catch (error) {
        if ((error as { code?: number }).code === 11000) throw new DuplicateError(name);
        throw error;
      }
    },
    async update(filter, set) {
      return (await (await col()).updateMany(filter as never, { $set: set as never })).matchedCount;
    },
    async increment(id, field, onCreate) {
      const row = await (await col()).findOneAndUpdate(
        { _id: id } as never,
        { $inc: { [field]: 1 }, $setOnInsert: onCreate } as never,
        { upsert: true, returnDocument: "after" },
      );
      return Number((row as Record<string, unknown> | null)?.[field] ?? 1);
    },
    async remove(filter) {
      return (await (await col()).deleteMany(filter as never)).deletedCount;
    },
  };
}

interface Shared {
  memory: Map<string, Map<string, Doc>>;
  db?: Promise<Db>;
  indexes?: Promise<unknown>;
}
const holder = globalThis as unknown as { __srp?: Shared };
const shared: Shared = (holder.__srp ??= { memory: new Map() });

function connect(): Promise<Db> {
  shared.db ??= (async () => {
    const client = new MongoClient(process.env.MONGODB_URI!, { maxPoolSize: 5 });
    await client.connect();
    const db = client.db(process.env.MONGODB_DB || "srp");
    // Reading can start at once. Only adding something new waits, because the rules against doubles live here.
    shared.indexes = Promise.all([
      ...Object.entries(UNIQUE).flatMap(([c, sets]) =>
        sets.map((keys) => db.collection(c).createIndex(Object.fromEntries(keys.map((k) => [k, 1])), { unique: true }))),
      ...Object.entries(INDEXES).flatMap(([c, keys]) => keys.map((k) => db.collection(c).createIndex({ [k]: 1 }))),
    ]);
    shared.indexes.catch(() => { shared.db = undefined; });
    return db;
  })().catch((error) => {
    shared.db = undefined;
    throw error;
  });
  return shared.db;
}

export function collection<T extends Doc>(name: string): Collection<T> {
  if (process.env.MONGODB_URI) return mongoCollection<T>(name, connect);
  if (process.env.VERCEL) throw new Error("MONGODB_URI is missing");
  if (!shared.memory.has(name)) shared.memory.set(name, new Map());
  const c = memoryCollection<T>(name, shared.memory.get(name) as Map<string, T>);
  const wait = Number(process.env.MEMORY_DELAY) || 0;
  return wait ? slowed(c, wait) : c;
}

/** Local speed checks: MEMORY_DELAY=90 imitates a database on another continent. */
function slowed<T extends Doc>(c: Collection<T>, ms: number): Collection<T> {
  const late = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => async (...a: A) => { await new Promise((r) => setTimeout(r, ms)); return f(...a); };
  return { find: late(c.find), findOne: late(c.findOne), insert: late(c.insert), update: late(c.update), increment: late(c.increment), remove: late(c.remove) };
}

/** Tests only. */
export async function clearStore() {
  for (const name of ["users", "patrols", "activities", "facts", "reflections", "feedback", "usage", "reactions", "sparks", "groups", "adventures", "settings"]) {
    await collection(name).remove({});
  }
}
