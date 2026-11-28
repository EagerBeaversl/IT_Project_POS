import * as React from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductPhoto({ src, className }: { src?: string | null; className?: string }) {
  const [failed, setFailed] = React.useState<string>();
  return <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-sunken text-muted-foreground", className)}>
    {src && failed !== src ? <img src={src} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" onError={() => setFailed(src)} /> : <Package aria-hidden className="size-4" />}
  </span>;
}

export async function prepareProductPhoto(file: File) {
  if (!/^(image\/jpeg|image\/png|image\/webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) {
    throw new Error("Choose a JPEG, PNG, or WebP image smaller than 8 MB.");
  }
  try {
    const image = await createImageBitmap(file);
    try {
      if (image.width * image.height > 25_000_000) throw new Error();
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 520 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error();
      ctx.fillStyle = "#f4f2ea";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.86).split(",")[1];
    } finally { image.close(); }
  } catch { throw new Error("Could not read this photo. Try a smaller JPEG, PNG, or WebP image."); }
}
