// Vercel serverless entry: every /api/* request runs through the same Hono app as the Bun server.
import { handle } from "hono/vercel";
import app from "../packages/web/src/api";

export const config = { runtime: "nodejs" };

export default handle(app);
