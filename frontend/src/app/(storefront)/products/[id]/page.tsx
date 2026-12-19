import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { ProductImage } from "@/components/product/ProductImage";
import { ProductPrice } from "@/components/product/ProductPrice";
import { WishlistButton } from "@/components/product/WishlistButton";
import { FALLBACK_NAME } from "@/lib/format";
import { getProduct } from "@/lib/products/service";

export async function generateMetadata({ params }: PageProps<"/products/[id]">): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return { title: product?.name ?? "Product" };
}

export default async function ProductPage({ params }: PageProps<"/products/[id]">) {
  const product = await getProduct((await params).id);
  if (!product) notFound();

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

      <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
        <ProductImage product={product} sizes="(min-width: 768px) 50vw, 100vw" />

        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{name}</h1>
            <WishlistButton product={product} />
          </div>
          <ProductPrice price={product.price} className="sm:text-3xl" />
          <p className={`text-sm font-medium ${product.inStock === false ? "text-red-600" : "text-green-700"}`}>
            {product.inStock === false ? "Out of stock" : "In stock"}
          </p>
          {product.description && <p className="whitespace-pre-line text-slate-600">{product.description}</p>}
          <div className="max-w-xs">
            <AddToCartButton product={product} />
          </div>
        </div>
      </div>
    </div>
  );
}
