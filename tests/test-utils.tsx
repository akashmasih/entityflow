import React, { type ReactElement, type ReactNode } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import { defineEntity } from "../src";

/**
 * Create a fresh QueryClient for each test to avoid cache leakage.
 * Disable retries and reduce timeouts for predictable tests.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

/** Wrapper that provides QueryClientProvider for useEntity and related hooks */
function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

/**
 * Render UI with QueryClientProvider. Use for components that use useEntity.
 */
export function renderWithClient(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) {
  const client = createTestQueryClient();
  return render(ui, {
    wrapper: createWrapper(client),
    ...options,
  });
}

export interface MockUser {
  id: number;
  name: string;
  email: string;
}

/** Default mock list response */
export const MOCK_USERS: MockUser[] = [
  { id: 1, name: "Alice", email: "alice@example.com" },
  { id: 2, name: "Bob", email: "bob@example.com" },
];

/**
 * Create mock fetchers that resolve with controllable data.
 * Return the resolve functions so tests can delay or reject.
 */
export function createMockUserFetchers() {
  const list = vi.fn().mockResolvedValue({ data: [...MOCK_USERS], total: 2 });
  const get = vi.fn().mockImplementation((id: number) =>
    Promise.resolve(MOCK_USERS.find((u) => u.id === id) ?? { id, name: "Unknown", email: "" })
  );
  const create = vi.fn().mockImplementation((data: { name: string; email: string }) =>
    Promise.resolve({ id: 99, ...data })
  );
  const update = vi.fn().mockImplementation((id: number, data: Partial<MockUser>) =>
    Promise.resolve({ ...MOCK_USERS.find((u) => u.id === id), ...data } as MockUser)
  );
  const remove = vi.fn().mockResolvedValue(undefined);

  return {
    list,
    get,
    create,
    update,
    remove,
  };
}

/**
 * Create a user entity for tests with optional overrides.
 * Uses a dedicated QueryClient so tests don't depend on setDefaultQueryClient.
 */
export function createUserEntity(
  fetchers: ReturnType<typeof createMockUserFetchers>,
  options?: { optimisticUpdates?: boolean; queryClient?: QueryClient }
) {
  const queryClient = options?.queryClient ?? createTestQueryClient();
  const entity = defineEntity<MockUser>({
    name: "users",
    fetcher: fetchers,
    queryClient,
    optimisticUpdates: options?.optimisticUpdates ?? true,
  });
  return { entity, queryClient };
}
