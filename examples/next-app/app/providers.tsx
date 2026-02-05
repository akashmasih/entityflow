"use client";

/**
 * Client-only providers. We create a single QueryClient here and set it as
 * the default for EntityFlow so that useEntity(postEntity) uses this client
 * without passing it into every entity definition.
 */

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setDefaultQueryClient } from "entityflow";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
          },
        },
      })
  );

  setDefaultQueryClient(queryClient);

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
