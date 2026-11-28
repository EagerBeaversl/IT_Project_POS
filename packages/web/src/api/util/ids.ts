import { randomUUID } from "node:crypto";

export const newId = () => randomUUID();

/** Freetown is UTC+0 all year, so the UTC calendar day is the shop day. */
export const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const dayRange = (day: string) => {
  const start = Date.parse(`${day}T00:00:00.000Z`);
  return { start, end: start + 24 * 60 * 60 * 1000 };
};
