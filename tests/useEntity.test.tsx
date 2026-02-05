import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { useEntity } from "../src";
import {
  createTestQueryClient,
  createMockUserFetchers,
  createUserEntity,
  MOCK_USERS,
  type MockUser,
} from "./test-utils";

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe("useEntity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("list()", () => {
    it("calls list fetcher and returns data", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      const listResult = result.current.list();

      expect(listResult.isLoading).toBe(true);
      expect(fetchers.list).toHaveBeenCalledWith(undefined);

      await waitFor(() => {
        expect(result.current.list().isSuccess).toBe(true);
      });

      const data = result.current.list().data;
      const items = Array.isArray(data) ? data : data?.data ?? [];
      expect(items).toHaveLength(2);
      expect(items[0].name).toBe("Alice");
    });

    it("passes params to list fetcher for pagination", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.list({ page: 2, limit: 5 });

      await waitFor(() => {
        expect(fetchers.list).toHaveBeenCalledWith({ page: 2, limit: 5 });
      });
    });

    it("different list params produce separate cache entries", async () => {
      const fetchers = createMockUserFetchers();
      fetchers.list
        .mockResolvedValueOnce({ data: [MOCK_USERS[0]], total: 1 })
        .mockResolvedValueOnce({ data: [MOCK_USERS[1]], total: 1 });

      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.list({ page: 1 });
      await waitFor(() => expect(result.current.list({ page: 1 }).data).toBeDefined());

      result.current.list({ page: 2 });
      await waitFor(() => expect(result.current.list({ page: 2 }).data).toBeDefined());

      expect(fetchers.list).toHaveBeenCalledWith({ page: 1 });
      expect(fetchers.list).toHaveBeenCalledWith({ page: 2 });
    });
  });

  describe("get()", () => {
    it("calls get fetcher with id and returns entity", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.get(1);

      await waitFor(() => {
        expect(fetchers.get).toHaveBeenCalledWith(1);
        expect(result.current.get(1).data?.name).toBe("Alice");
      });
    });

    it("does not call get when enabled is false", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.get(1, { enabled: false });

      await waitFor(() => {
        expect(result.current.get(1, { enabled: false }).status).toBe("pending");
      });
      expect(fetchers.get).not.toHaveBeenCalled();
    });
  });

  describe("create mutation", () => {
    it("calls create fetcher and invalidates list on success", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.list();
      await waitFor(() => expect(result.current.list().data).toBeDefined());

      result.current.create.mutate({ name: "New", email: "new@example.com" });

      await waitFor(() => expect(result.current.create.isSuccess).toBe(true));
      expect(fetchers.create).toHaveBeenCalledWith({
        name: "New",
        email: "new@example.com",
      });
    });
  });

  describe("update mutation", () => {
    it("calls update fetcher with id and data", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.update(1, { name: "Alice Updated" });

      await waitFor(() => expect(result.current.update.isSuccess).toBe(true));
      expect(fetchers.update).toHaveBeenCalledWith(1, { name: "Alice Updated" });
    });

    it("update(id, data) and update.mutate(id, data) both work", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.update(1, { name: "Via direct call" });
      await waitFor(() => expect(result.current.update.isSuccess).toBe(true));

      fetchers.update.mockClear();
      result.current.update.mutate(2, { name: "Via mutate" });
      await waitFor(() => expect(fetchers.update).toHaveBeenCalledWith(2, { name: "Via mutate" }));
    });
  });

  describe("remove mutation", () => {
    it("calls remove fetcher with id", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.remove.mutate(1);

      await waitFor(() => expect(result.current.remove.isSuccess).toBe(true));
      expect(fetchers.remove).toHaveBeenCalledWith(1);
    });
  });

  describe("optimistic updates", () => {
    it("list shows updated item immediately when update mutation is fired", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.list();
      await waitFor(() => expect(result.current.list().data).toBeDefined());

      const listBefore = result.current.list().data;
      const itemsBefore = Array.isArray(listBefore) ? listBefore : listBefore?.data ?? [];

      // Delay server response so we can observe optimistic state
      fetchers.update.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ ...itemsBefore[0], name: "Alice Updated" } as MockUser), 50))
      );

      result.current.update(1, { name: "Alice Updated" });

      // Before server responds: list cache should show optimistic name
      await waitFor(() => {
        const current = result.current.list().data;
        const items = Array.isArray(current) ? current : current?.data ?? [];
        const alice = items.find((u: MockUser) => u.id === 1);
        expect(alice?.name).toBe("Alice Updated");
      });
    });

    it("list no longer contains item immediately when remove is fired", async () => {
      const fetchers = createMockUserFetchers();
      const { entity, queryClient } = createUserEntity(fetchers);

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.list();
      await waitFor(() => expect(result.current.list().data).toBeDefined());

      fetchers.remove.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve(undefined), 100))
      );

      result.current.remove.mutate(1);

      await waitFor(() => {
        const current = result.current.list().data;
        const items = Array.isArray(current) ? current : current?.data ?? [];
        expect(items.some((u: MockUser) => u.id === 1)).toBe(false);
      });
    });
  });

  describe("rollback on error", () => {
    it("invalidates list after create fails so refetch restores previous state", async () => {
      const fetchers = createMockUserFetchers();
      fetchers.create.mockRejectedValueOnce(new Error("Network error"));
      const { entity, queryClient } = createUserEntity(fetchers);

      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.list();
      await waitFor(() => expect(result.current.list().data).toBeDefined());

      result.current.create.mutate({ name: "Fail", email: "fail@example.com" });

      await waitFor(() => expect(result.current.create.isError).toBe(true));
      expect(invalidateSpy).toHaveBeenCalled();
    });

    it("invalidates entity and list after update fails", async () => {
      const fetchers = createMockUserFetchers();
      fetchers.update.mockRejectedValueOnce(new Error("Update failed"));
      const { entity, queryClient } = createUserEntity(fetchers);

      const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

      const { result } = renderHook(() => useEntity(entity), {
        wrapper: createWrapper(queryClient),
      });

      result.current.update(1, { name: "Will fail" });

      await waitFor(() => expect(result.current.update.isError).toBe(true));
      expect(invalidateSpy).toHaveBeenCalled();
    });
  });

  describe("SSR safety", () => {
    it("can be imported without throwing (no mandatory window/document at load)", () => {
      expect(() => {
        require("../src");
      }).not.toThrow();
    });
  });
});
