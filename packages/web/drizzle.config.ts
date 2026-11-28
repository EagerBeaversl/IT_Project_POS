import { defineConfig } from "drizzle-kit";
import { fileURLToPath } from "node:url";

const url = process.env.DATABASE_URL!;
const schema = "./src/api/database/schema.ts";
const out = "./drizzle";

export default defineConfig(url?.startsWith("file:") ? {
  dialect: "sqlite",
  schema,
  out,
  dbCredentials: { url: url.startsWith("file://") ? fileURLToPath(url) : url.slice(5) },
} : {
  dialect: "turso",
  schema,
  out,
  dbCredentials: { url, authToken: process.env.DATABASE_AUTH_TOKEN },
});
