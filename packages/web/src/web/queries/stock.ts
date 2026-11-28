import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useMovements(productId?: string) {
  return useQuery(orpc.stock.movements.queryOptions({ input: { productId } }));
}

export function useStockChange() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: orpc.stock.movements.key() });
    qc.invalidateQueries({ queryKey: orpc.products.list.queryKey() });
    qc.invalidateQueries({ queryKey: orpc.reports.summary.queryKey() });
  };
  const receive = useMutation({ ...orpc.stock.receive.mutationOptions(), onSuccess: refresh });
  const adjust = useMutation({ ...orpc.stock.adjust.mutationOptions(), onSuccess: refresh });
  return { receive, adjust };
}
