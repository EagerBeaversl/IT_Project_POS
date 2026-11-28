import * as React from "react";
import { Pencil, PackagePlus, PackageX, X, Boxes } from "lucide-react";
import { useProducts, useSaveProduct, useDeactivateProduct, useDemoCatalog } from "../queries/products";
import { PageHeader, Card, CardTitle, Button, Field, inputClass, ErrorText, LoadError, Badge, stockTone, Empty, TableSkeleton, Spinner, useDelayed } from "../components/ui/kit";
import { le } from "../lib/money";
import { ProductPhoto, prepareProductPhoto } from "../components/product-photo";
import { cn } from "@/lib/utils";

type Product = { id: string; sku: string; barcode: string | null; name: string; category: string; costPrice: number; sellPrice: number; reorderLevel: number; stock: number; photoUrl: string | null; photoKind: "sample" | "photo" | null };
type Form = { sku: string; barcode: string; openingStock: string; name: string; category: string; costPrice: string; sellPrice: string; reorderLevel: string };
const blank: Form = { sku: "", barcode: "", openingStock: "", name: "", category: "", costPrice: "", sellPrice: "", reorderLevel: "5" };

export default function ProductsPage() {
  const products = useProducts();
  const { create, update } = useSaveProduct();
  const deactivate = useDeactivateProduct();
  const demo = useDemoCatalog();
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [form, setForm] = React.useState<Form>(blank);
  const [photo, setPhoto] = React.useState<string | null | undefined>();
  const [photoBusy, setPhotoBusy] = React.useState(false);
  const [photoError, setPhotoError] = React.useState<Error | null>(null);
  const [category, setCategory] = React.useState("");
  const [q, setQ] = React.useState("");
  const showSkeleton = useDelayed(products.isLoading);
  const all = (products.data as Product[] | undefined) ?? [];
  const needle = q.trim().toLowerCase();
  const categories = [...new Set(all.map((p) => p.category))].sort();
  const list = all.filter((p) => (!category || p.category === category) && [p.name, p.sku, p.barcode ?? "", p.category].some((value) => value.toLowerCase().includes(needle)));
  const busy = create.isPending || update.isPending || photoBusy;
  const preview = photo === undefined ? editing?.photoUrl : photo && `data:image/jpeg;base64,${photo}`;
  const saveError = create.error ?? update.error;

  function startEdit(p: Product) {
    setEditing(p);
    setPhoto(undefined);
    setPhotoError(null);
    setForm({ sku: p.sku, barcode: p.barcode ?? "", openingStock: "", name: p.name, category: p.category, costPrice: String(p.costPrice), sellPrice: String(p.sellPrice), reorderLevel: String(p.reorderLevel) });
    create.reset();
    update.reset();
  }
  function reset() {
    setEditing(null);
    setPhoto(undefined);
    setPhotoError(null);
    setForm(blank);
    create.reset();
    update.reset();
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const payload = {
      sku: form.sku.trim(),
      photo,
      barcode: form.barcode.trim() || null,
      name: form.name.trim(),
      category: form.category.trim(),
      costPrice: Number(form.costPrice) || 0,
      sellPrice: Number(form.sellPrice) || 0,
      reorderLevel: Number(form.reorderLevel) || 0,
    };
    if (editing) update.mutate({ id: editing.id, ...payload }, { onSuccess: reset });
    else create.mutate({ ...payload, openingStock: Number(form.openingStock) || 0 }, { onSuccess: reset });
  }
  const margin = Number(form.sellPrice) > 0 ? Math.round(((Number(form.sellPrice) - Number(form.costPrice)) / Number(form.sellPrice)) * 100) : null;

  return (
    <>
      <PageHeader title="Products" subtitle="The price list. A price change applies to new sales only."
        action={<Button variant="outline" disabled={demo.isPending || products.isLoading} onClick={() => {
          if (window.confirm("Add up to 48 sample products with illustrations, fictional prices and starting stock? Existing products and counts will not change.")) demo.mutate();
        }}>{demo.isPending ? <Spinner /> : <Boxes className="size-4" />} Load demo catalog</Button>}
      />
      {demo.data && <output className="mb-4 block rounded-lg bg-sunken px-4 py-3 text-sm">{demo.data.added === 0 ? "No new products added. The sample SKUs or barcodes already exist." : `${demo.data.added} demo products added with starting stock. ${demo.data.skipped} already existed.`}</output>}
      {demo.error && <div className="mb-4"><ErrorText error={demo.error} /></div>}
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-6">
        <Card className="min-w-0 p-0">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <input
              aria-label="Search products"
              className={cn(inputClass, "h-9 max-w-xs")}
              placeholder="Name, category, SKU or barcode"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select aria-label="Filter products by category" className={cn(inputClass, "h-9 w-auto max-w-48")} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <span className="text-[13px] text-muted-foreground tabular-nums">{list.length} of {all.length}</span>
          </div>
          {products.isError ? (
            <div className="p-5">
              <LoadError error={products.error} what="Products" onRetry={() => products.refetch()} />
            </div>
          ) : showSkeleton || (products.isLoading && !products.data) ? (
            <TableSkeleton rows={6} cols={5} />
          ) : all.length === 0 ? (
            <div className="px-5">
              <Empty text="No products yet. Add the first one on the right." />
            </div>
          ) : list.length === 0 ? (
            <div className="px-5">
              <Empty text="No products match these filters." action={<Button size="sm" variant="outline" onClick={() => { setQ(""); setCategory(""); }}>Clear filters</Button>} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="bg-sunken text-left text-[12px] font-medium text-muted-foreground">
                    <th className="px-5 py-2.5 font-medium">Product</th>
                    <th className="py-2.5 font-medium">SKU</th>
                    <th className="py-2.5 text-right font-medium">Cost</th>
                    <th className="py-2.5 text-right font-medium">Price</th>
                    <th className="py-2.5 text-right font-medium">Stock</th>
                    <th className="py-2.5 pr-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => (
                    <tr key={p.id} className={cn("border-t border-border hover:bg-sunken/60", editing?.id === p.id && "bg-accent-soft hover:bg-accent-soft")}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <ProductPhoto src={p.photoUrl} className="size-10" />
                          <div><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.category}</p></div>
                        </div>
                      </td>
                      <td className="py-3 text-muted-foreground"><div>{p.sku}</div>{p.barcode && <div className="text-xs tabular-nums">{p.barcode}</div>}</td>
                      <td className="py-3 text-right tabular-nums text-muted-foreground">{le(p.costPrice)}</td>
                      <td className="py-3 text-right font-medium tabular-nums">{le(p.sellPrice)}</td>
                      <td className="py-3 text-right">
                        <Badge tone={stockTone(p.stock, p.reorderLevel)}>{p.stock}</Badge>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex justify-end gap-0.5">
                          <Button size="icon" variant="ghost" className="size-8" disabled={busy} onClick={() => startEdit(p)} aria-label={`Edit ${p.name}`} title="Edit">
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="danger"
                            className="size-8"
                            aria-label={`Remove ${p.name}`}
                            title="Remove from price list"
                            disabled={deactivate.isPending}
                            onClick={() => {
                              if (window.confirm(`Remove ${p.name} from the price list? Its history is kept.`)) deactivate.mutate({ id: p.id });
                            }}
                          >
                            <PackageX className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <ErrorText error={deactivate.error} />
        </Card>

        <Card className="sticky top-8">
          <div className="mb-4 flex items-center justify-between">
            <CardTitle className="mb-0">{editing ? `Edit ${editing.name}` : "New product"}</CardTitle>
            {editing && (
              <button type="button" disabled={busy} onClick={reset} aria-label="Stop editing" className="fp-pressable grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-sunken hover:text-foreground">
                <X className="size-4" />
              </button>
            )}
          </div>
          <form className="flex flex-col gap-4" onSubmit={submit}>
            <Field label="Name">
              <input aria-label="Name" className={inputClass} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="SKU">
                <input aria-label="SKU" className={inputClass} required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
              </Field>
              <Field label="Category">
                <input aria-label="Category" className={inputClass} required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Cost (Le)">
                <input aria-label="Cost in Le" className={inputClass} inputMode="numeric" required value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value.replace(/\D/g, "") })} />
              </Field>
              <Field label="Price (Le)" hint={margin !== null ? `Margin ${margin}%` : undefined}>
                <input aria-label="Price in Le" className={inputClass} inputMode="numeric" required value={form.sellPrice} onChange={(e) => setForm({ ...form, sellPrice: e.target.value.replace(/\D/g, "") })} />
              </Field>
            </div>
            <Field label="Barcode (optional)" hint="Enter 8–14 digits. Leading zeros are kept.">
              <input aria-label="Barcode" className={inputClass} inputMode="numeric" pattern="[0-9]{8,14}" maxLength={14} value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value.replace(/\D/g, "") })} />
            </Field>
            {!editing && <Field label="Opening stock" hint="Records a stock movement when the product is saved.">
              <input aria-label="Opening stock" className={inputClass} type="number" min={0} max={1000000} step={1} value={form.openingStock} onChange={(e) => setForm({ ...form, openingStock: e.target.value })} />
            </Field>}
            <Field label="Reorder level" hint="Alert when stock falls to this number or below">
              <input aria-label="Reorder level" className={inputClass} inputMode="numeric" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value.replace(/\D/g, "") })} />
            </Field>
            <div>
              <div className="mb-2 flex items-center gap-3">
                <ProductPhoto src={preview} className="size-16" />
                {preview && <div className="flex flex-col items-start gap-1">
                  <span className="text-xs text-muted-foreground">{photo === undefined && editing?.photoKind === "sample" ? "Bundled sample illustration" : "Photo preview"}</span>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => { setPhoto(editing ? null : undefined); setPhotoError(null); }}>Remove photo</Button>
                </div>}
              </div>
              <Field label="Product photo" hint="Optional. JPEG, PNG or WebP, up to 8 MB. Stored with the shop database.">
              <input type="file" aria-label="Product photo" className="block w-full text-xs text-muted-foreground file:mr-2 file:rounded-md file:border file:border-border file:bg-sunken file:px-2 file:py-1 file:text-foreground" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setPhotoBusy(true); setPhotoError(null);
                try { setPhoto(await prepareProductPhoto(file)); }
                catch (err) { setPhotoError(err instanceof Error ? err : new Error("Photo could not be read.")); }
                finally { setPhotoBusy(false); }
              }} />
              </Field>
            </div>
            <ErrorText error={photoError ?? saveError} />
            <div className="flex gap-2 pt-1">
              <Button type="submit" disabled={busy} className="flex-1">
                {busy ? (
                  <>
                    <Spinner /> Saving
                  </>
                ) : editing ? (
                  <>
                    <Pencil className="size-4" /> Save changes
                  </>
                ) : (
                  <>
                    <PackagePlus className="size-4" /> Add product
                  </>
                )}
              </Button>
              {editing && (
                <Button type="button" variant="outline" disabled={busy} onClick={reset}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
