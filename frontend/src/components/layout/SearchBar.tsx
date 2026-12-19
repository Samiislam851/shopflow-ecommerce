"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { useProductQuery } from "@/hooks/use-product-query";

/**
 * Searches by name or description. The term lives in the URL (`?q=`). It is searched on Enter,
 * or once typing has paused for a second (a "debounce"). When the URL changes some other way
 * (back button, clear filters) the input is reset to match.
 */
export function SearchBar() {
  const { query, update, isPending } = useProductQuery();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (input.current && input.current.value.trim() !== query.q) input.current.value = query.q;
  }, [query.q]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        clearTimeout(timer.current);
        const value = new FormData(e.currentTarget).get("q");
        update({ q: typeof value === "string" ? value.trim().slice(0, 100) : "" });
      }}
      className="relative w-full"
    >
      <label htmlFor={id} className="sr-only">
        Search products by name or description
      </label>
      <input
        id={id}
        ref={input}
        name="q"
        type="search"
        defaultValue={query.q}
        maxLength={100}
        onChange={(e) => {
          const form = e.currentTarget.form;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => form?.requestSubmit(), 500);
        }}
        placeholder="Search products"
        className="h-11 w-full rounded-xl bg-slate-100 pr-20 pl-4 text-sm text-slate-900 placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
      />
      {query.q && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => update({ q: "" })}
          className="absolute top-1/2 right-11 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700"
        >
          <CloseIcon className="size-4" />
        </button>
      )}
      <button
        type="submit"
        aria-label="Search"
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1.5 text-slate-500 hover:text-blue-700"
      >
        <SearchIcon className={`size-5 ${isPending ? "animate-pulse text-blue-600" : ""}`} />
      </button>
    </form>
  );
}
