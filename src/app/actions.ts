"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getProducts, saveProducts } from "@/data/products-server";
import {
  syncProductPricing,
  type Product,
  type ProductPlan,
  type ProductStatus,
} from "@/data/products";
import { encryptSession, decryptSession, timingSafeCompare } from "@/lib/crypto";
import {
  deleteProductImageFile,
  normalizeImageUrl,
  saveProductImage,
} from "@/lib/product-image";
import { rateLimit } from "@/lib/rate-limit";
import { confirmManualOrderByAdmin } from "@/lib/manual-checkout";
import { staffLookupTicket, type StaffTicketLookup } from "@/lib/ticket-lookup";

const SESSION_COOKIE = "valky_admin_session";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 1 día

// Obtiene el secreto para cifrar sesiones
function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ??
    `session_derived_${process.env.ADMIN_PASSWORD ?? "fallback"}`
  );
}

// Auxiliar para verificar autenticación de administrador
async function verifyAdmin() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) throw new Error("Acceso no autorizado");

  const payload = decryptSession(raw, getSessionSecret());
  if (!payload || payload.admin !== true) {
    throw new Error("Acceso no autorizado");
  }
}

// Iniciar sesión (con rate-limit estricto anti fuerza bruta)
export async function adminLogin(
  password: string
): Promise<{ success: boolean; error?: string }> {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected) {
    return {
      success: false,
      error:
        "La contraseña del administrador no está configurada en .env.local (ADMIN_PASSWORD)",
    };
  }

  // --- Rate limit: 5 intentos por IP cada 15 minutos ---
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() ?? "unknown";
  const rl = rateLimit(`admin_login:${ip}`, 5, 15 * 60 * 1000);

  if (!rl.ok) {
    return {
      success: false,
      error:
        "Demasiados intentos. Tu IP ha sido bloqueada temporalmente. Inténtalo más tarde.",
    };
  }

  // --- Comparación en tiempo constante ---
  if (!timingSafeCompare(password.trim(), expected)) {
    return { success: false, error: "Contraseña incorrecta" };
  }

  // --- Crear sesión cifrada AES-256-GCM ---
  const sessionPayload = {
    admin: true,
    exp: Date.now() + SESSION_TTL_MS,
    iat: Date.now(),
  };

  const encrypted = encryptSession(sessionPayload, getSessionSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, encrypted, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 24, // 1 día
    path: "/",
  });

  return { success: true };
}

// Cerrar sesión
export async function adminLogout(): Promise<{ success: boolean }> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  return { success: true };
}

/** Confirmar pago cripto recibido (solo admin). */
export async function confirmCryptoPayment(
  orderId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await verifyAdmin();
    const order = await confirmManualOrderByAdmin(orderId);
    if (!order) {
      return { success: false, error: "Pedido no encontrado o ya confirmado" };
    }
    revalidatePath("/admin/orders");
    revalidatePath("/admin/verificar");
    return { success: true };
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Error al confirmar",
    };
  }
}

/** Buscar pedido por ID (solo admin / staff). */
export async function lookupTicketForStaff(
  ticketId: string
): Promise<StaffTicketLookup> {
  try {
    await verifyAdmin();
    return await staffLookupTicket(ticketId);
  } catch {
    return { found: false, error: "Acceso no autorizado" };
  }
}

// Verificar si el usuario actual es administrador (útil para proteger páginas en el servidor)
export async function checkIsAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE)?.value;
  if (!raw) return false;

  const payload = decryptSession(raw, getSessionSecret());
  return payload !== null && payload.admin === true;
}

// Subir imagen de producto (admin)
export async function uploadProductImage(
  productId: string,
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    await verifyAdmin();

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return { success: false, error: "Archivo no válido" };
    }

    const result = await saveProductImage(productId, file);
    if ("error" in result) {
      return { success: false, error: result.error };
    }

    return { success: true, url: result.url };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al subir la imagen",
    };
  }
}

function validatePlans(plans: ProductPlan[]): string | null {
  if (!plans.length) return "Añade al menos un plan de precio";
  const ids = new Set<string>();
  for (const plan of plans) {
    if (!plan.id.trim() || !plan.label.trim()) {
      return "Cada plan necesita ID y nombre (ej: 3d, 7d, 30d)";
    }
    if (plan.price <= 0) return "Todos los precios deben ser mayores que 0";
    if (ids.has(plan.id)) return "Los ID de cada plan deben ser únicos";
    ids.add(plan.id);
  }
  return null;
}

function buildProductBase(
  data: {
    id: string;
    name: string;
    slug: string;
    description: string;
    longDescription: string;
    featuresString: string;
    badge?: string;
    image?: string;
    systemRequirements?: string;
    changelog?: string;
    status?: ProductStatus;
  },
  plans: ProductPlan[]
): Product {
  const normalizedPlans = plans.map((p) => ({
    id: p.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ""),
    label: p.label.trim(),
    price: Number(p.price),
    currency: p.currency,
    days: p.days ? Number(p.days) : undefined,
  }));

  const withPlans =
    normalizedPlans.length > 1
      ? { plans: normalizedPlans }
      : normalizedPlans[0].id !== "default"
        ? { plans: normalizedPlans }
        : {};

  return syncProductPricing({
    id: data.id.trim(),
    name: data.name.trim(),
    slug: data.slug.trim().toLowerCase(),
    description: data.description.trim(),
    longDescription: data.longDescription.trim(),
    price: normalizedPlans[0].price,
    currency: normalizedPlans[0].currency,
    features: data.featuresString
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean),
    badge: data.badge?.trim() || undefined,
    image: normalizeImageUrl(data.image),
    systemRequirements: data.systemRequirements?.trim() || undefined,
    changelog: data.changelog?.trim() || undefined,
    status: data.status ?? "online",
    ...withPlans,
  });
}

// Añadir Producto
export async function addProduct(data: {
  id: string;
  name: string;
  slug: string;
  description: string;
  longDescription: string;
  featuresString: string;
  badge?: string;
  image?: string;
  systemRequirements?: string;
  changelog?: string;
  status?: ProductStatus;
  plans: ProductPlan[];
}): Promise<{ success: boolean; error?: string }> {
  try {
    await verifyAdmin();

    const list = await getProducts();

    // Verificar ID duplicado
    if (list.some((p) => p.id === data.id)) {
      return { success: false, error: "Ya existe un producto con este ID" };
    }
    // Verificar Slug duplicado
    if (list.some((p) => p.slug === data.slug)) {
      return { success: false, error: "Ya existe un producto con este Slug (enlace)" };
    }

    const planError = validatePlans(data.plans);
    if (planError) return { success: false, error: planError };

    const newProduct = buildProductBase(data, data.plans);

    list.push(newProduct);
    await saveProducts(list);

    // Revalidar cachés de Next.js
    revalidatePath("/");
    revalidatePath("/tienda");
    revalidatePath(`/producto/${newProduct.slug}`);

    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Error al guardar el producto" };
  }
}

// Editar Producto
export async function editProduct(
  id: string,
  data: {
    name: string;
    slug: string;
    description: string;
    longDescription: string;
    featuresString: string;
    badge?: string;
    image?: string;
    systemRequirements?: string;
    changelog?: string;
    status?: ProductStatus;
    plans: ProductPlan[];
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    await verifyAdmin();

    const list = await getProducts();
    const index = list.findIndex((p) => p.id === id);

    if (index === -1) {
      return { success: false, error: "Producto no encontrado" };
    }

    // Verificar slug duplicado en otros productos
    if (list.some((p) => p.slug === data.slug && p.id !== id)) {
      return { success: false, error: "Ya existe otro producto con este Slug (enlace)" };
    }

    const planError = validatePlans(data.plans);
    if (planError) return { success: false, error: planError };

    const previous = list[index];
    const newImage = normalizeImageUrl(data.image);

    const updatedProduct: Product = {
      ...buildProductBase({ ...data, id }, data.plans),
      id,
      image: newImage,
    };

    if (previous.image && previous.image !== newImage) {
      await deleteProductImageFile(previous.image);
    }

    const oldSlug = list[index].slug;
    list[index] = updatedProduct;
    await saveProducts(list);

    // Revalidar cachés
    revalidatePath("/");
    revalidatePath("/tienda");
    revalidatePath(`/producto/${oldSlug}`);
    revalidatePath(`/producto/${updatedProduct.slug}`);

    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Error al actualizar el producto" };
  }
}

// Eliminar Producto
export async function deleteProduct(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await verifyAdmin();

    const list = await getProducts();
    const product = list.find((p) => p.id === id);

    if (!product) {
      return { success: false, error: "Producto no encontrado" };
    }

    if (product.image) {
      await deleteProductImageFile(product.image);
    }

    const filtered = list.filter((p) => p.id !== id);
    await saveProducts(filtered);

    // Revalidar cachés
    revalidatePath("/");
    revalidatePath("/tienda");
    revalidatePath(`/producto/${product.slug}`);

    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Error al eliminar el producto" };
  }
}
