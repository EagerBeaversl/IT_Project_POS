import { z } from "zod";
import { desc, eq, like, and, type SQL } from "drizzle-orm";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";

export const audit = {
  /** Most recent 300 audit entries, optionally filtered by area and text. */
  list: adminOnly
    .input(z.object({ area: z.string().optional(), q: z.string().trim().max(80).optional() }))
    .handler(async ({ input }) => {
      const where: SQL[] = [];
      if (input.area) where.push(eq(schema.auditLog.area, input.area));
      if (input.q) where.push(like(schema.auditLog.summary, `%${input.q}%`));
      return db
        .select()
        .from(schema.auditLog)
        .where(where.length ? and(...where) : undefined)
        .orderBy(desc(schema.auditLog.createdAt))
        .limit(300);
    }),
};
