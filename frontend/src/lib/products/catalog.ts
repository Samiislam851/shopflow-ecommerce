import type { CategoryId, Product } from "./types";

/**
 * Temporary mock catalogue. It goes away once the UI is wired to the backend;
 * only `service.ts` imports it.
 */

type Attrs = Partial<
  Pick<
    Product,
    "system" | "condition" | "screen" | "memory" | "battery" | "camera" | "network"
  >
>;

let counter = 0;
function product(
  category: CategoryId,
  brand: string | null,
  name: string | null,
  price: number | null,
  tint: string,
  attrs: Attrs = {},
  extra: Partial<Product> = {},
): Product {
  counter += 1;
  const day = String(((counter * 7) % 28) + 1).padStart(2, "0");
  return {
    id: `p-${String(counter).padStart(3, "0")}`,
    category,
    brand,
    name,
    price,
    tint,
    inStock: true,
    condition: "new",
    createdAt: `2026-0${(counter % 9) + 1}-${day}T10:00:00Z`,
    description: name ? `${name}. Genuine product with 12 month warranty.` : null,
    ...attrs,
    ...extra,
  };
}

const ios5g: Attrs = { system: "ios", network: "5g" };
const android5g: Attrs = { system: "android", network: "5g" };

export const CATALOG: Product[] = [
  // Smartphones
  product("smartphones", "Apple", "Apple iPhone 16 Pro / 5G / 256 GB / Black Titanium", 1099, "#cbd5e1", { ...ios5g, screen: "6-7", memory: "8-256", battery: "3000-4000", camera: "over-64" }),
  product("smartphones", "Apple", "Apple iPhone 16 Pro Max / 5G / 256 GB / Natural Titanium", 1199, "#e2e8f0", { ...ios5g, screen: "6-7", memory: "8-256", battery: "4000-5000", camera: "over-64" }),
  product("smartphones", "Apple", "Apple iPhone 16 / 5G / 128 GB / Ultramarine", 799, "#93c5fd", { ...ios5g, screen: "6-7", memory: "8-128", battery: "3000-4000", camera: "13-48" }),
  product("smartphones", "Apple", "Apple iPhone 16 Plus / 5G / 128 GB / Pink", 899, "#bfdbfe", { ...ios5g, screen: "6-7", memory: "8-128", battery: "4000-5000", camera: "13-48" }),
  product("smartphones", "Apple", "Apple iPhone 16e / 128 GB / Black", 599, "#cbd5e1", { ...ios5g, screen: "6-7", memory: "8-128", battery: "3000-4000", camera: "13-48" }),
  product("smartphones", "Apple", "Apple iPhone 14 / 128 GB / Midnight", 549, "#94a3b8", { ...ios5g, screen: "6-7", memory: "8-128", battery: "3000-4000", camera: "13-48", condition: "refurbished" }),
  product("smartphones", "Samsung", "Samsung Galaxy S25 Ultra / 5G / 256 GB / Titanium Gray", 1299, "#a5b4fc", { ...android5g, screen: "6-7", memory: "12-256", battery: "4000-5000", camera: "over-64" }),
  product("smartphones", "Samsung", "Samsung Galaxy S25 / 5G / 128 GB / Navy", 799, "#93c5fd", { ...android5g, screen: "6-7", memory: "8-128", battery: "3000-4000", camera: "49-64" }),
  product("smartphones", "Samsung", "Samsung Galaxy A55 / 5G / 128 GB / Awesome Lilac", 399, "#c7d2fe", { ...android5g, screen: "6-7", memory: "8-128", battery: "4000-5000", camera: "49-64" }, { inStock: false }),
  product("smartphones", "Google", "Google Pixel 9 Pro / 5G / 256 GB / Obsidian", 999, "#bae6fd", { ...android5g, screen: "6-7", memory: "16-512", battery: "4000-5000", camera: "49-64" }),
  product("smartphones", "Google", "Google Pixel 8a / 128 GB / Bay", 349, "#7dd3fc", { ...android5g, screen: "6-7", memory: "8-128", battery: "3000-4000", camera: "49-64", condition: "renewed" }),
  product("smartphones", "Xiaomi", "Xiaomi 14T Pro / 5G / 512 GB / Titan Blue", 649, "#60a5fa", { ...android5g, screen: "6-7", memory: "16-512", battery: "over-5000", camera: "49-64" }),
  product("smartphones", "Xiaomi", "Xiaomi Redmi Note 13 / 4G / 128 GB", 179, "#bfdbfe", { system: "android", network: "4g", screen: "6-7", memory: "8-128", battery: "over-5000", camera: "over-64" }),

  // Watches
  product("watches", "Apple", "Apple Watch Ultra 2 / GPS + Cellular / 49mm Black Titanium", 799, "#cbd5e1", { system: "ios", network: "4g", screen: "under-6", battery: "under-3000" }),
  product("watches", "Apple", "Apple Watch Ultra 2 / GPS + Cellular / 49mm Natural Titanium", 799, "#e7e5e4", { system: "ios", network: "4g", screen: "under-6", battery: "under-3000" }),
  product("watches", "Apple", "Apple Watch Series 10 / GPS / 42mm Jet Black", 399, "#94a3b8", { system: "ios", network: "wifi", screen: "under-6", battery: "under-3000" }),
  product("watches", "Samsung", "Samsung Galaxy Watch 7 / 44mm / Green", 299, "#a7f3d0", { system: "android", network: "wifi", screen: "under-6", battery: "under-3000" }),
  product("watches", "Garmin", "Garmin Fenix 8 / 47mm AMOLED / Slate Gray", 999, "#93c5fd", { network: "wifi", screen: "under-6", battery: "under-3000" }, { inStock: false }),
  product("watches", "Google", "Google Pixel Watch 3 / 45mm / Matte Black", 349, "#bae6fd", { system: "android", network: "4g", screen: "under-6", battery: "under-3000" }),

  // Earphones
  product("earphones", "Apple", "Apple AirPods Pro 2 headphones Bluetooth White", 249, "#e2e8f0", { system: "ios", network: "wifi" }),
  product("earphones", "Apple", "Apple AirPods 4 with Active Noise Cancellation", 179, "#f1f5f9", { system: "ios", network: "wifi" }),
  product("earphones", "Sony", "Sony WF-1000XM5 Wireless Noise Cancelling Earbuds", 279, "#94a3b8", { network: "wifi" }),
  product("earphones", "Samsung", "Samsung Galaxy Buds3 Pro / Silver", 199, "#cbd5e1", { system: "android", network: "wifi" }),
  product("earphones", "Anker", "Anker Soundcore Liberty 4 NC", 79, "#bfdbfe", { network: "wifi" }),
  product("earphones", "Google", "Google Pixel Buds Pro 2 / Bay", 229, "#bae6fd", { system: "android", network: "wifi" }, { inStock: undefined }),

  // Tablets
  product("tablets", "Apple", 'Apple iPad Pro 13" M4 / 256 GB / Wi-Fi + 5G', 1299, "#cbd5e1", { ...ios5g, screen: "over-11", memory: "8-256", battery: "over-5000", camera: "up-to-12" }),
  product("tablets", "Apple", 'Apple iPad Air 11" M2 / 128 GB / Wi-Fi', 599, "#a5b4fc", { system: "ios", network: "wifi", screen: "7-11", memory: "8-128", battery: "over-5000", camera: "up-to-12" }),
  product("tablets", "Samsung", "Samsung Galaxy Tab S10+ / 256 GB / 5G", 999, "#93c5fd", { ...android5g, screen: "over-11", memory: "12-256", battery: "over-5000", camera: "13-48" }),
  product("tablets", "Lenovo", "Lenovo Tab P12 / 128 GB / Wi-Fi", 349, "#bfdbfe", { system: "android", network: "wifi", screen: "over-11", memory: "8-128", battery: "over-5000", camera: "13-48" }),
  product("tablets", "Xiaomi", "Xiaomi Pad 6 / 256 GB / Mist Blue", 379, "#7dd3fc", { system: "android", network: "wifi", screen: "7-11", memory: "8-256", battery: "over-5000", camera: "13-48" }, { inStock: false }),

  // Laptops
  product("laptops", "Apple", 'Apple MacBook Air 13" M3 / 16 GB / 512 GB', 1299, "#e2e8f0", { system: "ios", network: "wifi", screen: "over-11", memory: "16-512", battery: "over-5000" }),
  product("laptops", "Apple", 'Apple MacBook Pro 14" M4 Pro / 16 GB / 1 TB', 2399, "#94a3b8", { system: "ios", network: "wifi", screen: "over-11", memory: "16-1024", battery: "over-5000" }),
  product("laptops", "Asus", "Asus Zenbook 14 OLED / Core Ultra 7 / 16 GB / 1 TB", 1199, "#93c5fd", { network: "wifi", screen: "over-11", memory: "16-1024", battery: "over-5000" }),
  product("laptops", "Asus", "Asus ROG Zephyrus G14 / RTX 4060 / 16 GB / 1 TB", 1799, "#64748b", { network: "wifi", screen: "over-11", memory: "16-1024", battery: "over-5000" }),
  product("laptops", "Lenovo", "Lenovo ThinkPad X1 Carbon Gen 12 / 16 GB / 512 GB", 1699, "#475569", { network: "wifi", screen: "over-11", memory: "16-512", battery: "over-5000" }),
  product("laptops", "Dell", "Dell XPS 13 / Core Ultra 7 / 16 GB / 512 GB", 1249, "#cbd5e1", { network: "wifi", screen: "over-11", memory: "16-512", battery: "over-5000", condition: "refurbished" }),

  // Accessories
  product("accessories", "Anker", "Anker 140W USB-C Charging Cable 2 m", 29, "#bfdbfe", {}),
  product("accessories", "Anker", "Anker 737 Power Bank 24,000 mAh", 109, "#93c5fd", {}),
  product("accessories", "Apple", "Apple MagSafe Charger 1 m", 39, "#e2e8f0", { system: "ios" }),
  product("accessories", "Apple", "Apple 20W USB-C Power Adapter", 19, "#f1f5f9", { system: "ios" }),
  product("accessories", "Samsung", "Samsung 45W Super Fast Charger", 35, "#c7d2fe", { system: "android" }),
  product("accessories", "Sony", "Sony Premium Protective Case", 25, "#94a3b8", {}),

  // Incomplete records, to exercise the fallbacks
  product("accessories", null, "Universal Phone Stand (no brand listed)", 15, "#bae6fd", {}, { description: null }),
  product("smartphones", "Samsung", "Samsung Galaxy Z Flip6 / 256 GB", null, "#a5b4fc", { ...android5g, screen: "6-7", memory: "12-256" }, { inStock: undefined }),
  product("watches", null, null, 59, "#cbd5e1", {}, { description: null }),
];
