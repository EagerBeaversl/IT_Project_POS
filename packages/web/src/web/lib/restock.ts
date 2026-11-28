export function suggestedQty(product: { stock: number; reorderLevel: number }, pending: number) {
  return Math.max(0, Math.max(1, product.reorderLevel * 2) - product.stock - pending);
}
