import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { apiItem, fakeBackend } from "@/test/fake-api";

// The auth provider needs the whole app around it; these tests only need "someone is signed in".
// The mock is registered before the hook module is loaded, hence the dynamic import.
let h: typeof import("./use-wishlist");
beforeAll(async () => {
  jest.doMock("../components/auth/AuthProvider", () => ({ useAuth: () => ({ status: "authenticated" }) }));
  h = await import("./use-wishlist");
});

const product = (id: number, name = `Product ${id}`) => ({ id: String(id), name, category: "Phones", createdAt: "" });

/** Renders the hooks the wishlist UI uses, so tests read what a component would see. */
function mount() {
  return renderHook(() => ({ list: h.useWishlist(), notice: h.useWishlistNotice() }));
}

beforeEach(() => {
  document.cookie = "shopflow_at=; Path=/; Max-Age=0";
  act(() => {
    h.clearWishlist();
    h.dismissWishlistNotice();
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("loading the wishlist", () => {
  it("shows the saved products with their saved date and how many users want them", async () => {
    fakeBackend(() => ({ status: 200, data: [apiItem(7, "Phone", { wishlist_count: 3, added_at: "2026-12-19T10:00:00Z" })] }));
    const { result } = mount();

    await act(() => h.loadWishlist());

    const [item] = result.current.list.items;
    expect(result.current.list.loaded).toBe(true);
    expect(item).toMatchObject({ id: "7", name: "Phone", price: 1007, addedAt: "2026-12-19T10:00:00Z", wishlistCount: 3 });
    expect(result.current.list.has("7")).toBe(true);
    expect(result.current.list.count).toBe(1);
  });

  it("treats an admin (403) as an empty wishlist, not an error", async () => {
    fakeBackend(() => ({ status: 403 }));
    const { result } = mount();

    await act(() => h.loadWishlist());

    expect(result.current.list).toMatchObject({ items: [], loaded: true, failed: false });
  });

  it("reports a failed load, and a retry can recover", async () => {
    let down = true;
    fakeBackend(() => (down ? { status: 500 } : { status: 200, data: [apiItem(1, "Phone")] }));
    const { result } = mount();

    await act(() => h.loadWishlist());
    expect(result.current.list).toMatchObject({ failed: true, loaded: false });

    down = false;
    await act(() => h.loadWishlist());
    expect(result.current.list).toMatchObject({ failed: false, loaded: true, count: 1 });
  });
});

describe("the summary after sign-in", () => {
  it("gives the count and which products are saved without loading the list", async () => {
    const requests = fakeBackend(() => ({ status: 200, data: { count: 2, product_ids: [7, 9] } }));
    const { result } = mount();

    await act(() => h.loadWishlistSummary());

    expect(requests).toEqual(["GET /wishlist/summary"]);
    expect(result.current.list).toMatchObject({ count: 2, ready: true, loaded: false });
    expect(result.current.list.has("9")).toBe(true);
  });
});

describe("saving a product", () => {
  it("shows it at once and saves it on the server without fetching the list again", async () => {
    const requests = fakeBackend((method) =>
      method === "GET" ? { status: 200, data: [apiItem(7, "Phone", { wishlist_count: 4 })] } : { status: 204 },
    );
    const { result } = mount();

    await act(() => h.toggleWishlist(product(7, "Phone")));

    expect(requests).toEqual(["PUT /wishlist/7"]);
    expect(result.current.list).toMatchObject({ count: 1, loaded: false });
    expect(result.current.list.has("7")).toBe(true);
    expect(result.current.notice).toBeNull();
  });

  it("shows the product before the server has answered", async () => {
    let answer!: () => void;
    const held = new Promise<void>((resolve) => (answer = resolve));
    fakeBackend(async (method) => {
      if (method === "GET") return { status: 200, data: [apiItem(7, "Phone")] };
      await held; // the PUT stays in flight until the test lets it go
      return { status: 204 };
    });
    const { result } = mount();

    let saving!: Promise<void>;
    act(() => {
      saving = h.toggleWishlist(product(7, "Phone"));
    });
    expect(result.current.list.has("7")).toBe(true); // already listed, the server has not answered yet

    answer();
    await act(() => saving);
    expect(result.current.list.has("7")).toBe(true);
  });

  it.each([
    ["is offline", "offline" as const, "Check your connection"],
    ["no longer exists (404)", { status: 404 }, "no longer available"],
    ["is refused for an admin (403)", { status: 403 }, "Only customer accounts have a wishlist"],
    ["fails on the server (500)", { status: 500 }, "Please try again"],
  ])("takes the product back out and says why when the save %s", async (_name, reply, message) => {
    fakeBackend(() => reply);
    const { result } = mount();

    await act(() => h.toggleWishlist(product(7, "Phone")));

    expect(result.current.list.has("7")).toBe(false);
    expect(result.current.notice).toContain(message);
  });

  it("names the product in the message", async () => {
    fakeBackend(() => ({ status: 500 }));
    const { result } = mount();

    await act(() => h.toggleWishlist(product(7, "Phone X")));

    expect(result.current.notice).toBe('Couldn\'t save "Phone X" to your wishlist. Please try again.');
  });
});

describe("removing a product", () => {
  it("removes it and does not need to reload the list", async () => {
    const requests = fakeBackend((method) => (method === "GET" ? { status: 200, data: [apiItem(7, "Phone")] } : { status: 204 }));
    const { result } = mount();
    await act(() => h.loadWishlist());

    await act(() => h.toggleWishlist(product(7, "Phone")));

    expect(result.current.list.items).toEqual([]);
    expect(requests).toEqual(["GET /wishlist", "DELETE /wishlist/7"]);
  });

  it("puts the product back and says so when the removal fails", async () => {
    fakeBackend((method) => (method === "GET" ? { status: 200, data: [apiItem(7, "Phone")] } : { status: 500 }));
    const { result } = mount();
    await act(() => h.loadWishlist());

    await act(() => h.toggleWishlist(product(7, "Phone")));

    expect(result.current.list.has("7")).toBe(true);
    expect(result.current.notice).toBe('Couldn\'t remove "Phone" from your wishlist. Please try again.');
  });
});

describe("the failure message", () => {
  it("goes away on its own after a few seconds", async () => {
    jest.useFakeTimers();
    fakeBackend(() => ({ status: 500 }));
    const { result } = mount();
    await act(() => h.toggleWishlist(product(7)));
    expect(result.current.notice).not.toBeNull();

    act(() => {
      jest.advanceTimersByTime(6000);
    });

    expect(result.current.notice).toBeNull();
  });
});

describe("a visitor who is not signed in", () => {
  it("is sent to sign in instead of saving anything", async () => {
    const requests = fakeBackend(() => ({ status: 204 }));
    document.cookie = "shopflow_at=; Path=/; Max-Age=0"; // fakeBackend signed in; undo it
    // jsdom cannot navigate, so it reports the attempted page change as an error: that is the redirect.
    const navigation = jest.spyOn(console, "error").mockImplementation(() => {});
    const { result } = mount();

    await act(() => h.toggleWishlist(product(7)));

    expect(requests).toEqual([]);
    expect(result.current.list.has("7")).toBe(false);
    expect(navigation.mock.calls.flat().join(" ")).toContain("navigation");
    navigation.mockRestore();
  });
});

describe("a visitor who clicked a heart", () => {
  it("has that product saved once they sign in", async () => {
    const requests = fakeBackend((method) =>
      method === "GET" ? { status: 200, data: { count: 0, product_ids: [] } } : { status: 204 },
    );
    sessionStorage.setItem("shopflow.wishlist-pending", JSON.stringify(product(7, "Phone")));
    const { result } = mount();

    await act(() => h.loadWishlistSummary());

    expect(requests).toEqual(["GET /wishlist/summary", "PUT /wishlist/7"]);
    expect(result.current.list.has("7")).toBe(true);
    expect(sessionStorage.getItem("shopflow.wishlist-pending")).toBeNull();
  });
});
