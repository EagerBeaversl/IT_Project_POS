import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useCustomers() {
  return useQuery(orpc.customers.list.queryOptions());
}

export function useCustomer(id: string | null) {
  return useQuery({ ...orpc.customers.get.queryOptions({ input: { id: id ?? "" } }), enabled: !!id });
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: orpc.customers.key() });
    qc.invalidateQueries({ queryKey: orpc.cashup.today.queryKey() });
    qc.invalidateQueries({ queryKey: orpc.audit.list.key() });
  };
}

export function useSaveCustomer() {
  const refresh = useRefresh();
  const create = useMutation({ ...orpc.customers.create.mutationOptions(), onSuccess: refresh });
  const update = useMutation({ ...orpc.customers.update.mutationOptions(), onSuccess: refresh });
  return { create, update };
}

export function usePayCustomer() {
  const refresh = useRefresh();
  return useMutation({ ...orpc.customers.pay.mutationOptions(), onSuccess: refresh });
}

export function useDeactivateCustomer() {
  const refresh = useRefresh();
  return useMutation({ ...orpc.customers.deactivate.mutationOptions(), onSuccess: refresh });
}
