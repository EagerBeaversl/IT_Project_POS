import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { ORPCError } from "@orpc/server";
import sharp from "sharp";
import { db } from "../database";
import { productPhotos } from "../database/schema";

// The browser resizes first; the server still decodes and re-encodes every upload.
export const photoInput = z.string().max(800_000).regex(/^[A-Za-z0-9+/]+={0,2}$/, "Expected a raster image").nullable().optional();

export async function normalizeProductPhoto(photo: string | null | undefined) {
  if (!photo) return null;
  try {
    const bytes = Buffer.from(photo, "base64");
    // Only send JPEG, PNG or WebP to the raster decoder, never SVG/HTML.
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    if (!jpeg && !png && !webp) throw new Error("Not a supported raster file");
    const result = await sharp(bytes, { limitInputPixels: 16_000_000, failOn: "warning" })
      .rotate().resize(320, 320, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#f4f2ea" }).jpeg({ quality: 77 }).toBuffer();
    return result.toString("base64");
  } catch {
    throw new ORPCError("BAD_REQUEST", { message: "Use a valid JPEG, PNG or WebP product photo." });
  }
}

export async function saveProductPhoto(tx: Pick<typeof db, "insert">, productId: string, jpeg: string | null) {
  const key = jpeg ? randomBytes(24).toString("hex") : null;
  await tx.insert(productPhotos).values({ productId, key, jpeg })
    .onConflictDoUpdate({ target: productPhotos.productId, set: { key, jpeg } });
}

// Catalog images are shareable by opaque, versioned URL, not enumerable via this endpoint.
export async function productPhotoResponse(key: string) {
  if (!/^[a-f0-9]{48}$/.test(key)) return new Response(null, { status: 404 });
  const [row] = await db.select({ jpeg: productPhotos.jpeg }).from(productPhotos).where(eq(productPhotos.key, key));
  if (!row?.jpeg) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(row.jpeg, "base64")), { headers: {
    "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff",
  } });
}
