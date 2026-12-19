import type { ProductDetail, Review } from "@/lib/products/types";
import { Stars } from "./Stars";

export function ProductReviews({ product, reviews }: { product: ProductDetail; reviews: Review[] }) {
  return (
    <section aria-labelledby="reviews-heading" className="mt-14 border-t border-slate-200 pt-8">
      <h2 id="reviews-heading" className="text-xl font-bold text-slate-900">
        Reviews &amp; ratings
      </h2>

      {product.averageRating === null ? (
        <p className="mt-3 text-slate-600">No reviews yet.</p>
      ) : (
        <>
          <p className="mt-3 flex items-center gap-3">
            <span className="text-3xl font-bold text-slate-900">{product.averageRating}</span>
            <Stars rating={product.averageRating} />
            <span className="text-sm text-slate-600">{product.reviewCount} reviews</span>
          </p>
          <ul className="mt-6 divide-y divide-slate-100">
            {reviews.map((review) => (
              <li key={review.id} className="py-4">
                <div className="flex items-center gap-3 text-sm">
                  <Stars rating={review.rating} />
                  <span className="font-medium text-slate-900">{review.author}</span>
                  <time dateTime={review.createdAt} className="text-slate-500">
                    {new Date(review.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}
                  </time>
                </div>
                {review.comment && <p className="mt-2 text-slate-700">{review.comment}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
