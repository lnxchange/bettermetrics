import { beforeEach, describe, expect, it, vi } from "vitest";

import { getAuthProvider } from "./authProvider";

const signOut = vi.fn();
const assign = vi.fn();
const removeItem = vi.fn();

vi.mock("./supabase", () => ({
  getSupabaseClient: () => ({
    auth: { signOut },
  }),
}));

beforeEach(() => {
  signOut.mockReset();
  signOut.mockResolvedValue({ error: null });
  assign.mockReset();
  removeItem.mockReset();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  vi.stubGlobal("window", {
    localStorage: {
      getItem: () => null,
      setItem: () => undefined,
      removeItem,
    },
    location: { assign },
  });
});

describe("logout", () => {
  it("signs out with local scope so other sessions stay signed in", async () => {
    await getAuthProvider().logout({});

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(fetch).toHaveBeenCalledWith("/api/admin/crm-logout", {
      method: "POST",
      credentials: "same-origin",
    });
    expect(removeItem).toHaveBeenCalledWith("RaStore.auth.is_initialized");
    expect(removeItem).toHaveBeenCalledWith("RaStore.auth.current_sale");
    expect(assign).toHaveBeenCalledWith("/");
  });

  it("still signs out locally when the site logout request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));

    await getAuthProvider().logout({});

    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(assign).toHaveBeenCalledWith("/");
  });

  it("throws the sign-out error and does not leave the page", async () => {
    const error = { message: "sign out failed" };
    signOut.mockResolvedValue({ error });

    await expect(getAuthProvider().logout({})).rejects.toBe(error);
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(assign).not.toHaveBeenCalled();
  });
});
