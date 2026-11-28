import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useSettings() {
  return useQuery({ ...orpc.settings.get.queryOptions(), staleTime: 60_000 });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    ...orpc.settings.update.mutationOptions(),
    onSuccess: (row) => {
      qc.setQueryData(orpc.settings.get.queryKey(), row);
      qc.invalidateQueries({ queryKey: orpc.audit.list.key() });
    },
  });
}
