import { defineConfig } from "prisma/config";
import { migrationUrl } from "./src/lib/database-url";

// Migrations need a direct connection: they hold a lock that a pooled one loses.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: migrationUrl() },
});
