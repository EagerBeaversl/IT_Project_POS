import { db } from "../database";
import * as schema from "../database/schema";
import { newId } from "./ids";
import type { SessionUser } from "../middleware/auth";

export type AuditArea =
  | "product"
  | "stock"
  | "staff"
  | "customer"
  | "supplier"
  | "purchase"
  | "expense"
  | "stocktake"
  | "settings"
  | "sale"
  | "cashup";

type Executor = Pick<typeof db, "insert">;

/** Appends one line to the audit log. Pass the transaction when inside one. */
export async function audit(
  user: Pick<SessionUser, "id" | "fullName">,
  area: AuditArea,
  action: string,
  summary: string,
  exec: Executor = db,
) {
  await exec.insert(schema.auditLog).values({
    id: newId(),
    userId: user.id,
    userName: user.fullName,
    area,
    action,
    summary,
    createdAt: Date.now(),
  });
}
