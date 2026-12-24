import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { DB_SCHEMA } from "./database-url";

const store = globalThis as unknown as { db?: PrismaClient };

function connect() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 }, { schema: DB_SCHEMA });
  return new PrismaClient({ adapter });
}

// One client per server process, also across reloads in development.
export const db = store.db ?? connect();
store.db = db;
