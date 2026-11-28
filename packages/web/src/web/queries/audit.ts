import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useAuditLog(area?: string, q?: string) {
  return useQuery({ ...orpc.audit.list.queryOptions({ input: { area, q } }), placeholderData: keepPreviousData });
}
