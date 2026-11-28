import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function usePnl(period: "day" | "month") {
  return useQuery(orpc.profit.pnl.queryOptions({ input: { period } }));
}
