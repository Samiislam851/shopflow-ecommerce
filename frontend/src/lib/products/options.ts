import type { SortId } from "./types";

export interface Option {
  value: string;
  label: string;
}

export const PAGE_SIZE = 12;

/** Largest number the backend accepts for prices and pages. */
export const MAX_INT = 2_147_483_647;

export const SORT_OPTIONS: { id: SortId; label: string }[] = [
  { id: "newest", label: "Newest" },
  { id: "price_asc", label: "Price: low to high" },
  { id: "price_desc", label: "Price: high to low" },
  { id: "name_asc", label: "Name: A to Z" },
];
