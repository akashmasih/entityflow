import type { QueryClient } from "@tanstack/react-query";

let defaultQueryClient: QueryClient | null = null;

/**
 * Set the default query client instance
 */
export function setDefaultQueryClient(client: QueryClient): void {
  defaultQueryClient = client;
}

/**
 * Get the default query client instance
 * Throws if no default client is set
 */
export function getDefaultQueryClient(): QueryClient {
  if (!defaultQueryClient) {
    throw new Error(
      "No QueryClient found. Either provide a queryClient in entity config or set a default using setDefaultQueryClient()"
    );
  }
  return defaultQueryClient;
}
