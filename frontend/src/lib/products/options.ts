import type { FacetKey, SortId } from "./types";

export interface Option {
  value: string;
  label: string;
}

export const PAGE_SIZE = 12;
export const PRICE_MIN = 0;
export const PRICE_MAX = 2500;
export const PRICE_STEP = 10;

export const SORT_OPTIONS: { id: SortId; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name-asc", label: "Name: A to Z" },
  { id: "newest", label: "Newest" },
];

export const BRAND_OPTIONS: Option[] = [
  { value: "apple", label: "Apple" },
  { value: "samsung", label: "Samsung" },
  { value: "google", label: "Google" },
  { value: "asus", label: "Asus" },
  { value: "lenovo", label: "Lenovo" },
  { value: "sony", label: "Sony" },
  { value: "xiaomi", label: "Xiaomi" },
  { value: "garmin", label: "Garmin" },
  { value: "anker", label: "Anker" },
  { value: "dell", label: "Dell" },
];

export interface FacetSection {
  key: Exclude<FacetKey, "brand">;
  title: string;
  options: Option[];
  defaultOpen: boolean;
}

export const FACET_SECTIONS: FacetSection[] = [
  {
    key: "system",
    title: "System",
    defaultOpen: true,
    options: [
      { value: "ios", label: "iOS" },
      { value: "android", label: "Android" },
    ],
  },
  {
    key: "condition",
    title: "Condition",
    defaultOpen: true,
    options: [
      { value: "new", label: "New" },
      { value: "refurbished", label: "Refurbished" },
      { value: "renewed", label: "Renewed" },
    ],
  },
  {
    key: "screen",
    title: "Screen Size",
    defaultOpen: false,
    options: [
      { value: "under-6", label: 'Under 6"' },
      { value: "6-7", label: '6" – 7"' },
      { value: "7-11", label: '7" – 11"' },
      { value: "over-11", label: 'Over 11"' },
    ],
  },
  {
    key: "memory",
    title: "Ram & Storage",
    defaultOpen: false,
    options: [
      { value: "8-128", label: "8 GB / 128 GB" },
      { value: "8-256", label: "8 GB / 256 GB" },
      { value: "12-256", label: "12 GB / 256 GB" },
      { value: "16-512", label: "16 GB / 512 GB" },
      { value: "16-1024", label: "16 GB / 1 TB" },
    ],
  },
  {
    key: "battery",
    title: "Battery",
    defaultOpen: false,
    options: [
      { value: "under-3000", label: "Under 3000 mAh" },
      { value: "3000-4000", label: "3000 – 4000 mAh" },
      { value: "4000-5000", label: "4000 – 5000 mAh" },
      { value: "over-5000", label: "Over 5000 mAh" },
    ],
  },
  {
    key: "camera",
    title: "Camera",
    defaultOpen: false,
    options: [
      { value: "up-to-12", label: "Up to 12 MP" },
      { value: "13-48", label: "13 – 48 MP" },
      { value: "49-64", label: "49 – 64 MP" },
      { value: "over-64", label: "Over 64 MP" },
    ],
  },
  {
    key: "network",
    title: "Network",
    defaultOpen: false,
    options: [
      { value: "5g", label: "5G" },
      { value: "4g", label: "4G / LTE" },
      { value: "wifi", label: "Wi-Fi only" },
    ],
  },
];

export const FACET_KEYS: FacetKey[] = [
  "brand",
  ...FACET_SECTIONS.map((s) => s.key),
];

/** All valid values per facet, used to constrain anything coming from the URL. */
export const FACET_VALUES: Record<FacetKey, Set<string>> = {
  brand: new Set(BRAND_OPTIONS.map((o) => o.value)),
  system: new Set(),
  condition: new Set(),
  screen: new Set(),
  memory: new Set(),
  battery: new Set(),
  camera: new Set(),
  network: new Set(),
};
for (const section of FACET_SECTIONS) {
  FACET_VALUES[section.key] = new Set(section.options.map((o) => o.value));
}
