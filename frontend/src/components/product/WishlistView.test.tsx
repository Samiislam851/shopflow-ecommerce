import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { apiItem, fakeBackend } from "@/test/fake-api";

// The wishlist page and the message that appears over it, as a shopper sees them.
let h: typeof import("@/hooks/use-wishlist");
let WishlistView: typeof import("./WishlistView").WishlistView;
let WishlistNotice: typeof import("./WishlistNotice").WishlistNotice;

beforeAll(async () => {
  jest.doMock("../auth/AuthProvider", () => ({ useAuth: () => ({ status: "authenticated" }) }));
  h = await import("@/hooks/use-wishlist");
  ({ WishlistView } = await import("./WishlistView"));
  ({ WishlistNotice } = await import("./WishlistNotice"));
});

beforeEach(() => {
  document.cookie = "shopflow_at=; Path=/; Max-Age=0";
  act(() => {
    h.clearWishlist();
    h.dismissWishlistNotice();
  });
});

const items = [
  apiItem(1, "Phone One", { wishlist_count: 3, added_at: "2026-12-19T10:00:00Z" }),
  apiItem(2, "Phone Two", { wishlist_count: 1, added_at: "2026-12-18T10:00:00Z" }),
];

function renderPage() {
  return render(
    <>
      <WishlistView />
      <WishlistNotice />
    </>,
  );
}

const rows = () => screen.queryAllByRole("article");

describe("the wishlist page", () => {
  it("lists each saved product with its details, saved date and how many users want it", async () => {
    fakeBackend(() => ({ status: 200, data: items }));
    await act(() => h.loadWishlist());

    renderPage();

    expect(rows()).toHaveLength(2);
    const first = within(rows()[0]);
    expect(first.getByText("Phone One")).toBeTruthy();
    expect(first.getByText("Phone One description")).toBeTruthy();
    expect(first.getByText("Saved on 19 Dec 2026")).toBeTruthy();
    expect(first.getByText("3 users want it")).toBeTruthy();
    expect(within(rows()[1]).getByText("1 user wants it")).toBeTruthy();
    expect(screen.getByText("2 saved items.")).toBeTruthy();
  });

  it("has a red Remove button on every row", async () => {
    fakeBackend(() => ({ status: 200, data: items }));
    await act(() => h.loadWishlist());

    renderPage();

    const buttons = screen.getAllByRole("button", { name: /^Remove from wishlist: / });
    expect(buttons).toHaveLength(2);
    expect(buttons.every((b) => b.className.includes("text-red-600"))).toBe(true);
  });

  it("says so when nothing is saved", async () => {
    fakeBackend(() => ({ status: 200, data: [] }));
    await act(() => h.loadWishlist());

    renderPage();

    expect(screen.getByText("Nothing saved yet")).toBeTruthy();
  });

  it("shows a loading message until the list arrives", () => {
    fakeBackend(() => ({ status: 200, data: items }));

    renderPage();

    expect(screen.getByText("Loading your wishlist…")).toBeTruthy();
    expect(rows()).toHaveLength(0);
  });

  it("shows an error with Try again when the list cannot be loaded, and recovers on retry", async () => {
    let down = true;
    fakeBackend(() => (down ? { status: 500 } : { status: 200, data: items }));
    await act(() => h.loadWishlist());
    renderPage();
    expect(screen.getByText("Couldn't load your wishlist")).toBeTruthy();

    down = false;
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    });

    expect(rows()).toHaveLength(2);
  });
});

describe("removing from the wishlist page", () => {
  it("takes the row away and tells the server", async () => {
    const requests = fakeBackend((method) => (method === "GET" ? { status: 200, data: items } : { status: 204 }));
    // Opening the page fetches the list; wait for that before removing a row.
    await act(async () => {
      renderPage();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove from wishlist: Phone One" }));
    });

    expect(rows()).toHaveLength(1);
    expect(screen.queryByText("Phone One")).toBeNull();
    expect(requests).toContain("DELETE /wishlist/1");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("brings the row back and shows a message when the server refuses", async () => {
    fakeBackend((method) => (method === "GET" ? { status: 200, data: items } : { status: 500 }));
    await act(() => h.loadWishlist());
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove from wishlist: Phone One" }));
    });

    expect(rows()).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toContain('Couldn\'t remove "Phone One" from your wishlist');
  });

  it("explains a lost connection, and the message can be dismissed", async () => {
    fakeBackend((method) => (method === "GET" ? { status: 200, data: items } : "offline"));
    await act(() => h.loadWishlist());
    renderPage();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Remove from wishlist: Phone Two" }));
    });
    expect(screen.getByRole("alert").textContent).toContain("Check your connection and try again");

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
