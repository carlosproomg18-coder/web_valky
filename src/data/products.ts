export type ProductPlan = {
  id: string;
  label: string;
  price: number;
  currency: "eur" | "usd";
  days?: number;
};

export type ProductStatus = "online" | "updating" | "detected";

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  longDescription: string;
  price: number;
  currency: "eur" | "usd";
  features: string[];
  badge?: string;
  image?: string;
  plans?: ProductPlan[];
  systemRequirements?: string;
  changelog?: string;
  status?: ProductStatus;
};

export function formatPrice(price: number, currency: ProductPlan["currency"]): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(price);
}

export function getProductPlans(product: Product): ProductPlan[] {
  if (product.plans && product.plans.length > 0) {
    return product.plans;
  }
  return [
    {
      id: "default",
      label: "Licencia",
      price: product.price,
      currency: product.currency,
    },
  ];
}

export function hasMultiplePlans(product: Product): boolean {
  return getProductPlans(product).length > 1;
}

export function getLowestPlan(product: Product): ProductPlan {
  const plans = getProductPlans(product);
  return plans.reduce((min, p) => (p.price < min.price ? p : min), plans[0]);
}

export function getPlanById(product: Product, planId: string): ProductPlan | undefined {
  return getProductPlans(product).find((p) => p.id === planId);
}

export function syncProductPricing(product: Product): Product {
  const plans = getProductPlans(product);
  const lowest = plans.reduce((min, p) => (p.price < min.price ? p : min), plans[0]);
  const keepPlans =
    product.plans && product.plans.length > 0
      ? product.plans
      : plans.length > 1
        ? plans
        : undefined;

  return {
    ...product,
    plans: keepPlans,
    price: lowest.price,
    currency: lowest.currency,
    status: product.status ?? "online",
  };
}

export const STATUS_LABELS: Record<ProductStatus, string> = {
  online: "Operativo",
  updating: "Actualizando",
  detected: "En riesgo / detectado",
};
