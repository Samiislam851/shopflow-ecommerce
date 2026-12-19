import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { ProductOverview } from "@/components/product/ProductOverview";
import { ProductReviews } from "@/components/product/ProductReviews";
import { FALLBACK_NAME } from "@/lib/format";
import { getProduct, getReviews } from "@/lib/products/service";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product?.name ?? "Product" };
}

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();
  const reviews = await getReviews(id);

  const name = product.name?.trim() || FALLBACK_NAME;
  const category = product.category && {
    label: product.category,
    href: `/products?category=${encodeURIComponent(product.category)}`,
  };

  return (
    <div className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          ...(category ? [category] : []),
          { label: name },
        ]}
      />

      <ProductOverview product={product} />
      <ProductReviews product={product} reviews={reviews} />
    </div>
  );
}
