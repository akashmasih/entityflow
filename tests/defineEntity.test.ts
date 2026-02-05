import { describe, it, expect, beforeEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { defineEntity, setDefaultQueryClient } from "../src";

describe("defineEntity", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
    setDefaultQueryClient(queryClient);
  });

  it("returns an entity instance with config, getListKey, getKey, getQueryClient", () => {
    const entity = defineEntity({
      name: "users",
      fetcher: {
        list: async () => ({ data: [] }),
        get: async (id) => ({ id, name: "Test" }),
      },
    });

    expect(entity.config).toBeDefined();
    expect(entity.config.name).toBe("users");
    expect(typeof entity.getListKey).toBe("function");
    expect(typeof entity.getKey).toBe("function");
    expect(typeof entity.getQueryClient).toBe("function");
    expect(entity.getQueryClient()).toBe(queryClient);
  });

  it("getListKey returns stable key with prefix and list suffix when no params", () => {
    const entity = defineEntity({
      name: "users",
      fetcher: { list: async () => ({ data: [] }) },
    });

    const key = entity.getListKey();
    expect(key).toEqual(["users", "list"]);
  });

  it("getListKey includes sorted params for consistent cache keys", () => {
    const entity = defineEntity({
      name: "users",
      fetcher: { list: async () => ({ data: [] }) },
    });

    const key1 = entity.getListKey({ page: 1, limit: 10 });
    const key2 = entity.getListKey({ limit: 10, page: 1 });
    expect(key1).toEqual(key2);
    expect(key1).toEqual(["users", "list", { limit: 10, page: 1 }]);
  });

  it("getKey returns [prefix, id] for single entity", () => {
    const entity = defineEntity({
      name: "users",
      fetcher: { get: async (id) => ({ id, name: "Test" }) },
    });

    expect(entity.getKey(1)).toEqual(["users", 1]);
    expect(entity.getKey("abc")).toEqual(["users", "abc"]);
  });

  it("uses cacheKeyPrefix when provided", () => {
    const entity = defineEntity({
      name: "users",
      cacheKeyPrefix: "app:users",
      fetcher: { list: async () => ({ data: [] }) },
    });

    expect(entity.getListKey()).toEqual(["app:users", "list"]);
    expect(entity.getKey(1)).toEqual(["app:users", 1]);
  });

  it("uses provided queryClient instead of default", () => {
    const customClient = new QueryClient();
    const entity = defineEntity({
      name: "users",
      queryClient: customClient,
      fetcher: { list: async () => ({ data: [] }) },
    });

    expect(entity.getQueryClient()).toBe(customClient);
  });

});
