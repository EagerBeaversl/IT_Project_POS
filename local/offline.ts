import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const web = join(root, "packages", "web");
const store = join(root, "local-data");
const dbFile = join(store, "freetownpos.db");
const settingUp = process.argv[2] === "setup";
const bin = process.execPath;
// Loopback by default so the POS is not exposed on the shop Wi-Fi. Sandboxes set FREETOWNPOS_HOST=0.0.0.0.
const host = process.env.FREETOWNPOS_HOST || "127.0.0.1";
const env = { ...process.env, FREETOWNPOS_OFFLINE: "1", DATABASE_URL: "file:../../local-data/freetownpos.db", DATABASE_AUTH_TOKEN: "" };

if (!existsSync(join(root, "node_modules"))) {
  console.error("Install dependencies once with bun install --frozen-lockfile.");
  process.exit(1);
}

if (settingUp) {
  mkdirSync(store, { recursive: true });
} else if (!existsSync(dbFile)) {
  console.error("First run: bun run offline:setup");
  process.exit(1);
}

const args = settingUp ? ["--bun", "run", "drizzle-kit", "push"] : ["--bun", "run", "vite", "--host", host];
const child = Bun.spawn([bin, ...args], { cwd: web, env, stdin: "inherit", stdout: "inherit", stderr: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
const status = await child.exited;
if (settingUp && status === 0) console.log("Local database ready. Run bun run offline and open http://127.0.0.1:4200.");
process.exit(status);
