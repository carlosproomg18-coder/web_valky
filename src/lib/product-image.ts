import fs from "fs/promises";
import path from "path";
import { getSupabaseAdmin, isSupabaseEnabled } from "@/lib/supabase";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "products");
const MAX_BYTES = 3 * 1024 * 1024;
const BUCKET = "products";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function normalizeImageUrl(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") || trimmed.startsWith("http")) return trimmed;
  return undefined;
}

export async function saveProductImage(
  productId: string,
  file: File
): Promise<{ url: string } | { error: string }> {
  if (!file.size) return { error: "No se seleccionó ningún archivo" };
  if (file.size > MAX_BYTES) return { error: "La imagen no puede superar 3 MB" };

  const ext = MIME_TO_EXT[file.type];
  if (!ext) return { error: "Formato no válido. Usa JPG, PNG, WebP o GIF" };

  const safeId = productId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) return { error: "ID de producto inválido" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${safeId}.${ext}`;

  const supabase = getSupabaseAdmin();
  if (isSupabaseEnabled() && supabase) {
    await supabase.storage.from(BUCKET).upload(filename, buffer, {
      contentType: file.type,
      upsert: true,
    });

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(filename);
    return { url: data.publicUrl };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  for (const oldExt of Object.values(MIME_TO_EXT)) {
    await fs.unlink(path.join(UPLOAD_DIR, `${safeId}.${oldExt}`)).catch(() => undefined);
  }
  await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return { url: `/uploads/products/${filename}` };
}

export async function deleteProductImageFile(imageUrl?: string): Promise<void> {
  if (!imageUrl) return;

  if (imageUrl.includes("/storage/v1/object/public/products/")) {
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const name = imageUrl.split("/products/").pop();
      if (name) await supabase.storage.from(BUCKET).remove([name]);
    }
    return;
  }

  if (!imageUrl.startsWith("/uploads/products/")) return;
  const filename = path.basename(imageUrl);
  if (!filename || filename.includes("..")) return;
  await fs.unlink(path.join(UPLOAD_DIR, filename)).catch(() => undefined);
}
