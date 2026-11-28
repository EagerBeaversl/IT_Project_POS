import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useStocktake() {
  return useQuery(orpc.stocktake.current.queryOptions());
}

export function useStocktakeHistory() {
  return useQuery(orpc.stocktake.history.queryOptions());
}

export function useStocktakeActions() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: orpc.stocktake.key() });
    qc.invalidateQueries({ queryKey: orpc.products.list.queryKey() });
    qc.invalidateQueries({ queryKey: orpc.stock.movements.key() });
    qc.invalidateQueries({ queryKey: orpc.audit.list.key() });
  };
  const start = useMutation({ ...orpc.stocktake.start.mutationOptions(), onSuccess: refresh });
  // Counting a line only refreshes the sheet, not stock.
  const setCount = useMutation({
    ...orpc.stocktake.setCount.mutationOptions(),
    onSuccess: () => qc.invalidateQueries({ queryKey: orpc.stocktake.current.queryKey() }),
  });
  const post = useMutation({ ...orpc.stocktake.post.mutationOptions(), onSuccess: refresh });
  const cancel = useMutation({ ...orpc.stocktake.cancel.mutationOptions(), onSuccess: refresh });
  return { start, setCount, post, cancel };
}
