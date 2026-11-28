import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export const usePracticeStatus = () => useQuery(orpc.practice.status.queryOptions());
export function useLoadPractice() {
  const qc = useQueryClient();
  return useMutation({ ...orpc.practice.load.mutationOptions(), onSuccess: () => { void qc.invalidateQueries(); } });
}
