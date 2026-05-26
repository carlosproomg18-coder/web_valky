import { checkIsAdmin } from "@/app/actions";
import { getProducts } from "@/data/products-server";
import { redirect } from "next/navigation";
import { DashboardContent } from "./DashboardContent";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard | Valky",
};

export default async function AdminDashboardPage() {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) {
    redirect("/admin");
  }

  const products = await getProducts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <DashboardContent initialProducts={products} />
    </div>
  );
}
