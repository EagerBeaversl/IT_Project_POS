import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useRecentSales() {
  return useQuery(orpc.sales.recent.queryOptions({ input: { limit: 30 } }));
}

export type SalesFilter = { q?: string; method?: "cash" | "mobile_money" | "credit"; cashierId?: string; from?: string; to?: string };

export function useSalesCashiers() {
  return useQuery(orpc.sales.cashiers.queryOptions());
}

export function useSalesList(filter: SalesFilter) {
  return useQuery({ ...orpc.sales.list.queryOptions({ input: filter }), placeholderData: keepPreviousData });
}

export function useSale(id: string | null) {
  return useQuery({ ...orpc.sales.get.queryOptions({ input: { id: id ?? "" } }), enabled: !!id });
}

export function useCreateSale() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.sales.create.mutationOptions(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orpc.products.list.queryKey() });
      qc.invalidateQueries({ queryKey: orpc.sales.recent.key() });
      qc.invalidateQueries({ queryKey: orpc.sales.list.key() });
      qc.invalidateQueries({ queryKey: orpc.cashup.today.queryKey() });
      qc.invalidateQueries({ queryKey: orpc.stock.movements.key() });
      qc.invalidateQueries({ queryKey: orpc.customers.key() });
      qc.invalidateQueries({ queryKey: orpc.audit.list.key() });
    },
  });
}
