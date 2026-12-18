"use client";

import { primaryButton, StateMessage } from "@/components/common/StateMessage";

export default function ProductsError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="mx-auto max-w-[96rem] px-4 py-12 sm:px-6 lg:px-10">
      <StateMessage
        variant="error"
        title="We couldn’t load the products"
        description="Something went wrong on our side, or your connection dropped. Your filters are kept — try again."
      >
        <button type="button" onClick={() => retry()} className={primaryButton}>
          Try again
        </button>
      </StateMessage>
    </div>
  );
}
