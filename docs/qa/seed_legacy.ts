// Builds a single-shop database as it was before multi-shop, with one user, for the legacy adoption check.
// Usage: bun docs/qa/seed_legacy.ts /path/to/legacy.db
// Then start the server with DATABASE_URL=file:/path/to/legacy.db and an empty REGISTRY_URL.
// Sign in as olduser / PIN 4321 (password legacy-pw-1). Expected: the account is adopted into shop "legacy".
import { createClient } from "@libsql/client";
import { SHOP_SCHEMA_STATEMENTS } from "../../packages/web/src/api/database/bootstrap.ts";
import { hashPassword } from "../../packages/web/src/api/util/password.ts";

const file = process.argv[2];
if (!file) throw new Error("Pass the path of the legacy database file");
const c = createClient({ url: `file:${file}` });
await c.batch(SHOP_SCHEMA_STATEMENTS.map((sql) => ({ sql, args: [] })), "write");
await c.execute({
  sql: "insert into users (id,username,full_name,role,password_hash,pin_hash,active,created_at) values (?,?,?,?,?,?,1,?)",
  args: ["legacy_user_1", "olduser", "Old Owner", "admin", await hashPassword("legacy-pw-1"), await hashPassword("4321"), Date.now()],
});
console.log("seeded", file);
