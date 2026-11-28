import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function usePurchases(status?: "ordered" | "received" | "cancelled") {
  return useQuery(orpc.purchases.list.queryOptions({ input: { status } }));
}

export function useOnOrder() {
  return useQuery(orpc.purchases.onOrder.queryOptions());
}

export function usePurchase(id: string | null) {
  return useQuery({ ...orpc.purchases.get.queryOptions({ input: { id: id ?? "" } }), enabled: !!id });
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: orpc.purchases.key() });
    qc.invalidateQueries({ queryKey: orpc.suppliers.key() });
    qc.invalidateQueries({ queryKey: orpc.products.list.queryKey() });
    qc.invalidateQueries({ queryKey: orpc.stock.movements.key() });
    qc.invalidateQueries({ queryKey: orpc.audit.list.key() });
  };
}

export function usePurchaseActions() {
  const refresh = useRefresh();
  const create = useMutation({ ...orpc.purchases.create.mutationOptions(), onSuccess: refresh });
  const receive = useMutation({ ...orpc.purchases.receive.mutationOptions(), onSuccess: refresh });
  const cancel = useMutation({ ...orpc.purchases.cancel.mutationOptions(), onSuccess: refresh });
  return { create, receive, cancel };
}
