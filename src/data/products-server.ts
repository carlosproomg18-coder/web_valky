import fs from "fs/promises";
import path from "path";
import { getSupabaseAdmin, isSupabaseEnabled } from "@/lib/supabase";
import { type Product, syncProductPricing } from "./products";

const filePath = path.join(process.cwd(), "src/data/products.json");

function normalizeList(products: Product[]): Product[] {
  return products.map((p) => syncProductPricing(p));
}

function rowToProduct(row: Record<string, unknown>): Product {
  return syncProductPricing({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description),
    longDescription: String(row.long_description),
    price: Number(row.price),
    currency: row.currency as Product["currency"],
    features: (row.features as string[]) ?? [],
    plans: row.plans as Product["plans"],
    badge: row.badge ? String(row.badge) : undefined,
    image: row.image ? String(row.image) : undefined,
    systemRequirements: row.system_requirements
      ? String(row.system_requirements)
      : undefined,
    changelog: row.changelog ? String(row.changelog) : undefined,
    status: (row.status as Product["status"]) ?? "online",
  });
}

function productToRow(product: Product) {
  const p = syncProductPricing(product);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    long_description: p.longDescription,
    price: p.price,
    currency: p.currency,
    features: p.features,
    plans: p.plans ?? null,
    badge: p.badge ?? null,
    image: p.image ?? null,
    system_requirements: p.systemRequirements ?? null,
    changelog: p.changelog ?? null,
    status: p.status ?? "online",
    updated_at: new Date().toISOString(),
  };
}

async function getProductsFromFile(): Promise<Product[]> {
  try {
    const data = await fs.readFile(filePath, "utf-8");
    return normalizeList(JSON.parse(data) as Product[]);
  } catch {
    return [];
  }
}

async function saveProductsToFile(products: Product[]): Promise<void> {
  const normalized = normalizeList(products);
  await fs.writeFile(filePath, JSON.stringify(normalized, null, 2), "utf-8");
}

async function getProductsFromSupabase(): Promise<Product[]> {
  const supabase = getSupabaseAdmin()!;
  const { data, error } = await supabase.from("products").select("*").order("name");
  if (error) throw error;
  if (!data?.length) return getProductsFromFile();
  return data.map((row) => rowToProduct(row as Record<string, unknown>));
}

async function saveProductsToSupabase(products: Product[]): Promise<void> {
  const supabase = getSupabaseAdmin()!;
  const rows = normalizeList(products).map(productToRow);
  const { error } = await supabase.from("products").upsert(rows, { onConflict: "id" });
  if (error) throw error;
  await saveProductsToFile(products);
}

export async function getProducts(): Promise<Product[]> {
  if (isSupabaseEnabled()) {
    try {
      return await getProductsFromSupabase();
    } catch (err) {
      console.error("[products] Supabase falló, usando JSON:", err);
    }
  }
  return getProductsFromFile();
}

export async function saveProducts(products: Product[]): Promise<void> {
  if (isSupabaseEnabled()) {
    await saveProductsToSupabase(products);
    return;
  }
  await saveProductsToFile(products);
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  const list = await getProducts();
  return list.find((p) => p.slug === slug);
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const list = await getProducts();
  return list.find((p) => p.id === id);
}
