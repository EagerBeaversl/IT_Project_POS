import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useProducts() {
  return useQuery(orpc.products.list.queryOptions());
}

export function useSaveProduct() {
  const qc = useQueryClient();
  const refresh = () => refreshInventory(qc);
  const create = useMutation({ ...orpc.products.create.mutationOptions(), onSuccess: refresh });
  const update = useMutation({ ...orpc.products.update.mutationOptions(), onSuccess: refresh });
  return { create, update };
}

export function useDeactivateProduct() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.products.deactivate.mutationOptions(),
    onSuccess: () => qc.invalidateQueries({ queryKey: orpc.products.list.queryKey() }),
  });
}

function refreshInventory(qc: QueryClient) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: orpc.products.list.queryKey() }),
    qc.invalidateQueries({ queryKey: orpc.stock.movements.key() }),
    qc.invalidateQueries({ queryKey: orpc.reports.summary.queryKey() }),
    qc.invalidateQueries({ queryKey: orpc.audit.list.key() }),
  ]);
}

export function useDemoCatalog() {
  const qc = useQueryClient();
  return useMutation({ ...orpc.products.loadDemoCatalog.mutationOptions(), onSuccess: () => refreshInventory(qc) });
}
