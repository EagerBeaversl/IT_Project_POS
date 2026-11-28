import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useReports() {
  return useQuery(orpc.reports.summary.queryOptions());
}
