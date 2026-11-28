import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useToday() {
  return useQuery(orpc.cashup.today.queryOptions());
}

export function useCashHistory() {
  return useQuery(orpc.cashup.history.queryOptions());
}

export function useSubmitCashUp() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.cashup.submit.mutationOptions(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orpc.cashup.today.queryKey() });
      qc.invalidateQueries({ queryKey: orpc.cashup.history.queryKey() });
      qc.invalidateQueries({ queryKey: orpc.reports.summary.queryKey() });
    },
  });
}
