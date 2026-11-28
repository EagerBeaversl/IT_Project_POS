import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useExpenses(from?: string, to?: string) {
  return useQuery(orpc.expenses.list.queryOptions({ input: { from, to } }));
}

export function useExpenseActions() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: orpc.expenses.key() });
    qc.invalidateQueries({ queryKey: orpc.profit.key() });
    qc.invalidateQueries({ queryKey: orpc.cashup.today.queryKey() });
    qc.invalidateQueries({ queryKey: orpc.audit.list.key() });
  };
  const create = useMutation({ ...orpc.expenses.create.mutationOptions(), onSuccess: refresh });
  const remove = useMutation({ ...orpc.expenses.delete.mutationOptions(), onSuccess: refresh });
  return { create, remove };
}
