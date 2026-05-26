"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  addProduct,
  editProduct,
  deleteProduct,
  adminLogout,
  uploadProductImage,
} from "@/app/actions";
import { ProductImage } from "@/components/ProductImage";
import type { Product, ProductPlan, ProductStatus } from "@/data/products";
import { formatPrice, getProductPlans, hasMultiplePlans } from "@/data/products";

type Props = {
  initialProducts: Product[];
};

export function DashboardContent({ initialProducts }: Props) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [formId, setFormId] = useState("");
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formLongDesc, setFormLongDesc] = useState("");
  const [formPlans, setFormPlans] = useState<ProductPlan[]>([
    { id: "default", label: "Licencia", price: 0, currency: "eur" },
  ]);
  const [formFeatures, setFormFeatures] = useState("");
  const [formBadge, setFormBadge] = useState("");
  const [formStatus, setFormStatus] = useState<ProductStatus>("online");
  const [formSystemReq, setFormSystemReq] = useState("");
  const [formChangelog, setFormChangelog] = useState("");
  const [formImage, setFormImage] = useState("");
  const [formImageFile, setFormImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const router = useRouter();

  function setImagePreviewFromFile(file: File | null) {
    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    if (!file) {
      setImagePreview(null);
      return;
    }
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleLogout() {
    await adminLogout();
    router.push("/admin");
  }

  function openAddForm() {
    setEditingId(null);
    setFormId("");
    setFormName("");
    setFormSlug("");
    setFormDesc("");
    setFormLongDesc("");
    setFormPlans([{ id: "default", label: "Licencia", price: 0, currency: "eur" }]);
    setFormFeatures("");
    setFormBadge("");
    setFormStatus("online");
    setFormSystemReq("");
    setFormChangelog("");
    setFormImage("");
    setFormImageFile(null);
    setImagePreviewFromFile(null);
    setError(null);
    setIsFormOpen(true);
  }

  function openEditForm(product: Product) {
    setEditingId(product.id);
    setFormId(product.id);
    setFormName(product.name);
    setFormSlug(product.slug);
    setFormDesc(product.description);
    setFormLongDesc(product.longDescription);
    setFormPlans(getProductPlans(product));
    setFormFeatures(product.features.join("\n"));
    setFormBadge(product.badge || "");
    setFormStatus(product.status ?? "online");
    setFormSystemReq(product.systemRequirements || "");
    setFormChangelog(product.changelog || "");
    setFormImage(product.image || "");
    setFormImageFile(null);
    setImagePreview(product.image || null);
    setError(null);
    setIsFormOpen(true);
  }

  function handleImageFileChange(file: File | null) {
    setFormImageFile(file);
    setImagePreviewFromFile(file);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    let imageUrl = formImage.trim() || undefined;

    if (formImageFile) {
      if (!formId.trim()) {
        setError("Define el ID del producto antes de subir una imagen");
        setLoading(false);
        return;
      }
      const fd = new FormData();
      fd.append("file", formImageFile);
      const upload = await uploadProductImage(formId.trim(), fd);
      if (!upload.success) {
        setError(upload.error ?? "Error al subir la imagen");
        setLoading(false);
        return;
      }
      imageUrl = upload.url;
    }

    const data = {
      id: formId,
      name: formName,
      slug: formSlug,
      description: formDesc,
      longDescription: formLongDesc,
      featuresString: formFeatures,
      badge: formBadge || undefined,
      image: imageUrl,
      systemRequirements: formSystemReq || undefined,
      changelog: formChangelog || undefined,
      status: formStatus,
      plans: formPlans,
    };

    if (editingId) {
      const res = await editProduct(editingId, data);
      if (res.success) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === editingId
              ? {
                  ...p,
                  name: data.name,
                  slug: data.slug,
                  description: data.description,
                  longDescription: data.longDescription,
                  price: Math.min(...data.plans.map((p) => p.price)),
                  currency: data.plans[0].currency,
                  plans: data.plans.length > 1 ? data.plans : undefined,
                  features: data.featuresString
                    .split("\n")
                    .map((f) => f.trim())
                    .filter(Boolean),
                  badge: data.badge,
                  image: data.image,
                  systemRequirements: data.systemRequirements,
                  changelog: data.changelog,
                  status: data.status,
                }
              : p
          )
        );
        setIsFormOpen(false);
      } else {
        setError(res.error ?? "Error al actualizar el producto");
      }
    } else {
      const res = await addProduct(data);
      if (res.success) {
        const newProd: Product = {
          id: data.id,
          name: data.name,
          slug: data.slug,
          description: data.description,
          longDescription: data.longDescription,
          price: Math.min(...data.plans.map((p) => p.price)),
          currency: data.plans[0].currency,
          plans: data.plans.length > 1 ? data.plans : undefined,
          features: data.featuresString
            .split("\n")
            .map((f) => f.trim())
            .filter(Boolean),
          badge: data.badge,
          image: data.image,
          systemRequirements: data.systemRequirements,
          changelog: data.changelog,
          status: data.status,
        };
        setProducts((prev) => [...prev, newProd]);
        setIsFormOpen(false);
      } else {
        setError(res.error ?? "Error al añadir el producto");
      }
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Estás seguro de que deseas eliminar este producto?")) {
      return;
    }

    const res = await deleteProduct(id);
    if (res.success) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } else {
      alert(res.error ?? "Error al eliminar el producto");
    }
  }

  // Genera automáticamente el slug basado en el nombre (al crear)
  function handleNameChange(name: string) {
    setFormName(name);
    if (!editingId) {
      const slugged = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      setFormSlug(slugged);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header del Dashboard */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--valky-border)] pb-6">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-widest text-valky-white">
            Panel de Productos
          </h1>
          <p className="mt-1 text-sm text-valky-muted">
            Gestiona el catálogo de cheats que se muestra a los clientes.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Link href="/admin/verificar" className="valky-btn-primary text-xs px-4 py-2">
            Verificar ID
          </Link>
          <Link href="/admin/orders" className="valky-btn-ghost text-xs px-4 py-2">
            Ver pedidos
          </Link>
          <button onClick={openAddForm} className="valky-btn-primary text-xs px-4 py-2">
            Añadir Producto
          </button>
          <button onClick={handleLogout} className="valky-btn-ghost text-xs px-4 py-2 border-red-500/20 text-red-400 hover:border-red-500 hover:text-red-500">
            Cerrar Sesión
          </button>
        </div>
      </div>

      {/* Grid de Productos */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {products.length === 0 ? (
          <div className="col-span-full valky-card p-12 text-center text-valky-muted">
            No hay productos registrados en la tienda.
          </div>
        ) : (
          products.map((p) => (
            <div key={p.id} className="valky-card overflow-hidden p-0 flex flex-col justify-between h-full">
              <div className="relative aspect-[16/10] w-full shrink-0">
                <ProductImage src={p.image} alt={p.name} fill sizes="200px" />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <div className="flex items-start justify-between gap-4">
                  {p.badge && (
                    <span className="bg-valky-red px-2 py-0.5 text-[10px] font-bold uppercase text-valky-white">
                      {p.badge}
                    </span>
                  )}
                  <span className="font-mono text-xs text-valky-muted uppercase break-all ml-auto">
                    ID: {p.id}
                  </span>
                </div>
                <h3 className="text-lg font-bold uppercase tracking-wide text-valky-white mt-2">
                  {p.name}
                </h3>
                <p className="text-xs text-valky-red font-mono mt-1">/{p.slug}</p>
                <p className="mt-3 text-xs leading-relaxed text-valky-muted line-clamp-3">
                  {p.description}
                </p>
                <ul className="mt-4 space-y-1">
                  {p.features.slice(0, 3).map((f) => (
                    <li key={f} className="text-[11px] text-valky-silver flex gap-2">
                      <span className="text-valky-red">▸</span> {f}
                    </li>
                  ))}
                  {p.features.length > 3 && (
                    <li className="text-[10px] text-valky-muted italic">
                      + {p.features.length - 3} más
                    </li>
                  )}
                </ul>

                <div className="mt-6 border-t border-[var(--valky-border)] pt-4 flex items-center justify-between gap-4">
                  <div>
                    {hasMultiplePlans(p) && (
                      <p className="text-[10px] uppercase tracking-widest text-valky-muted">Desde</p>
                    )}
                    <span className="text-xl font-bold text-valky-white">
                      {formatPrice(p.price, p.currency)}
                    </span>
                    {hasMultiplePlans(p) && (
                      <p className="text-[10px] text-valky-red">{getProductPlans(p).length} planes</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditForm(p)}
                      className="valky-btn-ghost text-[10px] px-3 py-1.5"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="valky-btn-ghost text-[10px] px-3 py-1.5 border-red-500/20 text-red-400 hover:border-red-500 hover:text-red-500"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal del Formulario (Añadir/Editar) */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-valky-black/80 backdrop-blur-md p-4 overflow-y-auto">
          <div className="valky-card p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto my-auto relative">
            <button
              onClick={() => setIsFormOpen(false)}
              className="absolute top-4 right-4 text-valky-muted hover:text-valky-white text-xl font-bold"
            >
              ✕
            </button>
            <h2 className="text-xl font-bold uppercase tracking-wider text-valky-white border-b border-[var(--valky-border)] pb-3 mb-6">
              {editingId ? "Editar Producto" : "Nuevo Producto"}
            </h2>

            <form onSubmit={handleFormSubmit} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                    ID del Producto (único, sin espacios)
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingId}
                    value={formId}
                    onChange={(e) => setFormId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))}
                    placeholder="ej: cheat-tactical-v2"
                    className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 font-mono text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors disabled:opacity-40"
                    style={{
                      clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                    Nombre del Producto
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="ej: HUD Hack Pro"
                    className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors"
                    style={{
                      clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                    }}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                    Slug / Enlace URL (ej: /producto/nombre-del-slug)
                  </label>
                  <input
                    type="text"
                    required
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                    placeholder="ej: hud-hack-pro"
                    className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 font-mono text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors"
                    style={{
                      clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                    Etiqueta (Badge - Opcional)
                  </label>
                  <input
                    type="text"
                    value={formBadge}
                    onChange={(e) => setFormBadge(e.target.value)}
                    placeholder="ej: Más vendido"
                    className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors"
                    style={{
                      clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                    }}
                  />
                </div>
              </div>

              <div className="border border-[var(--valky-border)] p-4 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-valky-white">
                    Planes de precio / duración
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setFormPlans((prev) => [
                        ...prev,
                        {
                          id: `plan-${prev.length + 1}`,
                          label: "",
                          price: 0,
                          currency: "usd",
                        },
                      ])
                    }
                    className="valky-btn-ghost text-[10px] px-3 py-1.5"
                  >
                    + Añadir plan
                  </button>
                </div>
                <p className="text-[10px] text-valky-muted">
                  Un solo plan = precio fijo. Varios planes = el cliente elige (3 días, 7 días, 1 mes…).
                </p>
                <div className="space-y-3">
                  {formPlans.map((plan, index) => (
                    <div
                      key={index}
                      className="grid gap-3 sm:grid-cols-12 border border-[var(--valky-border)]/60 p-3 bg-valky-black/30"
                    >
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase text-valky-muted mb-1">ID</label>
                        <input
                          type="text"
                          required
                          value={plan.id}
                          onChange={(e) => {
                            const next = [...formPlans];
                            next[index] = {
                              ...plan,
                              id: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""),
                            };
                            setFormPlans(next);
                          }}
                          placeholder="3d"
                          className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-2 py-1.5 font-mono text-xs text-valky-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] uppercase text-valky-muted mb-1">Nombre</label>
                        <input
                          type="text"
                          required
                          value={plan.label}
                          onChange={(e) => {
                            const next = [...formPlans];
                            next[index] = { ...plan, label: e.target.value };
                            setFormPlans(next);
                          }}
                          placeholder="3 Días"
                          className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-2 py-1.5 text-xs text-valky-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase text-valky-muted mb-1">Precio</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={plan.price || ""}
                          onChange={(e) => {
                            const next = [...formPlans];
                            next[index] = { ...plan, price: Number(e.target.value) };
                            setFormPlans(next);
                          }}
                          className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-2 py-1.5 font-mono text-xs text-valky-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase text-valky-muted mb-1">Moneda</label>
                        <select
                          value={plan.currency}
                          onChange={(e) => {
                            const next = [...formPlans];
                            next[index] = {
                              ...plan,
                              currency: e.target.value as "eur" | "usd",
                            };
                            setFormPlans(next);
                          }}
                          className="w-full border border-[var(--valky-border)] bg-valky-black px-2 py-1.5 text-xs text-valky-white"
                        >
                          <option value="eur">EUR</option>
                          <option value="usd">USD</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase text-valky-muted mb-1">Días</label>
                        <input
                          type="number"
                          min={1}
                          value={plan.days ?? ""}
                          onChange={(e) => {
                            const next = [...formPlans];
                            next[index] = {
                              ...plan,
                              days: e.target.value ? Number(e.target.value) : undefined,
                            };
                            setFormPlans(next);
                          }}
                          placeholder="3"
                          className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-2 py-1.5 font-mono text-xs text-valky-white"
                        />
                      </div>
                      <div className="sm:col-span-1 flex items-end">
                        {formPlans.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setFormPlans((prev) => prev.filter((_, i) => i !== index))
                            }
                            className="text-valky-red text-xs hover:underline w-full py-1.5"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[var(--valky-border)] p-4 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-valky-white">
                  Imagen del producto
                </p>

                <div className="relative mx-auto aspect-[16/10] max-w-md w-full">
                  <ProductImage
                    src={imagePreview || formImage || undefined}
                    alt="Vista previa"
                    fill
                    sizes="400px"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                    Subir archivo (JPG, PNG, WebP, GIF — máx. 3 MB)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) =>
                      handleImageFileChange(e.target.files?.[0] ?? null)
                    }
                    className="w-full text-xs text-valky-muted file:mr-4 file:border-0 file:bg-valky-red file:px-3 file:py-2 file:text-xs file:font-semibold file:uppercase file:text-valky-white file:cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                    O pegar URL de imagen
                  </label>
                  <input
                    type="url"
                    value={formImage}
                    onChange={(e) => {
                      setFormImage(e.target.value);
                      if (!formImageFile) setImagePreview(e.target.value || null);
                    }}
                    placeholder="https://... o /uploads/products/mi-cheat.jpg"
                    className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 font-mono text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors"
                    style={{
                      clipPath:
                        "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                    }}
                  />
                </div>
                <p className="text-[10px] text-valky-muted">
                  Deja vacío para quitar la imagen. Si subes archivo, tiene prioridad sobre la URL.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                  Descripción Corta
                </label>
                <input
                  type="text"
                  required
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Se muestra en la lista de productos (máximo 80-100 caracteres)."
                  className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors"
                  style={{
                    clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                  Descripción Detallada
                </label>
                <textarea
                  required
                  rows={4}
                  value={formLongDesc}
                  onChange={(e) => setFormLongDesc(e.target.value)}
                  placeholder="Se muestra en la página de detalle del producto. Describe a fondo tu cheat."
                  className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors resize-none"
                  style={{
                    clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                  }}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                    Estado del cheat
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as ProductStatus)}
                    className="w-full border border-[var(--valky-border)] bg-valky-black px-4 py-2 text-sm text-valky-white"
                  >
                    <option value="online">Operativo</option>
                    <option value="updating">Actualizando</option>
                    <option value="detected">Detectado / en riesgo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                  Requisitos del sistema (opcional)
                </label>
                <textarea
                  rows={3}
                  value={formSystemReq}
                  onChange={(e) => setFormSystemReq(e.target.value)}
                  placeholder="Windows 10/11 64-bit&#10;Desactivar Secure Boot..."
                  className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 text-sm text-valky-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                  Changelog / última actualización (opcional)
                </label>
                <textarea
                  rows={3}
                  value={formChangelog}
                  onChange={(e) => setFormChangelog(e.target.value)}
                  placeholder="v2.1 — Compatible con patch 9.0..."
                  className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 font-mono text-sm text-valky-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-valky-muted mb-2">
                  Características (Una por línea)
                </label>
                <textarea
                  required
                  rows={3}
                  value={formFeatures}
                  onChange={(e) => setFormFeatures(e.target.value)}
                  placeholder="ej:&#10;Actualizaciones gratuitas&#10;Soporte prioritario&#10;Antiban garantizado"
                  className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-2 font-mono text-sm text-valky-white placeholder-valky-muted/30 focus:border-valky-red focus:outline-none transition-colors resize-none"
                  style={{
                    clipPath: "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
                  }}
                />
              </div>

              {error && (
                <p className="text-sm text-valky-red text-center" role="alert">
                  {error}
                </p>
              )}

              <div className="flex gap-4 border-t border-[var(--valky-border)] pt-6 justify-end">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="valky-btn-ghost text-xs px-5 py-2.5"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="valky-btn-primary text-xs px-5 py-2.5 disabled:opacity-60"
                >
                  {loading ? "Guardando..." : "Guardar Producto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
