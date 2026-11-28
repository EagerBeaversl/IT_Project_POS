import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useSuppliers(archived = false) {
  return useQuery(orpc.suppliers.list.queryOptions({ input: { archived } }));
}

export function usePriceHistory(productId: string) {
  return useQuery(orpc.suppliers.priceHistory.queryOptions({ input: { productId: productId || undefined } }));
}

export function useSupplier(id: string | null) {
  return useQuery({ ...orpc.suppliers.get.queryOptions({ input: { id: id ?? "" } }), enabled: !!id });
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: orpc.suppliers.key() });
    qc.invalidateQueries({ queryKey: orpc.audit.list.key() });
  };
}

export function useSaveSupplier() {
  const refresh = useRefresh();
  const create = useMutation({ ...orpc.suppliers.create.mutationOptions(), onSuccess: refresh });
  const update = useMutation({ ...orpc.suppliers.update.mutationOptions(), onSuccess: refresh });
  return { create, update };
}

export function useDeactivateSupplier() {
  const refresh = useRefresh();
  return useMutation({ ...orpc.suppliers.deactivate.mutationOptions(), onSuccess: refresh });
}

export function useReactivateSupplier() {
  const refresh = useRefresh();
  return useMutation({ ...orpc.suppliers.reactivate.mutationOptions(), onSuccess: refresh });
}
