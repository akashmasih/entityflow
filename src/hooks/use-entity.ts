import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { UseQueryOptions, UseMutationOptions } from "@tanstack/react-query";
import type {
  EntityInstance,
  PaginationParams,
  ListResponse,
} from "../types";
import {
  invalidateListQueries,
  invalidateEntityQuery,
  invalidateAllEntityQueries,
} from "../core/invalidation";
import {
  applyOptimisticUpdate,
  applyOptimisticCreate,
  applyOptimisticRemove,
} from "../core/optimistic-updates";

/**
 * Normalize list response to ListResponse format
 */
function normalizeListResponse<TData>(
  data: TData[] | ListResponse<TData>
): ListResponse<TData> {
  if (Array.isArray(data)) {
    return { data };
  }
  return data;
}

/**
 * Extract data array from list response
 */
function extractDataArray<TData>(
  data: TData[] | ListResponse<TData> | undefined
): TData[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return data.data ?? [];
}

/**
 * Hook for entity CRUD operations
 * 
 * @example
 * ```ts
 * const users = useEntity(userEntity)
 * 
 * // List
 * const { data, isLoading } = users.list({ page: 1 })
 * 
 * // Get single
 * const { data: user } = users.get(1)
 * 
 * // Mutations
 * users.create.mutate({ name: "John" })
 * users.update.mutate({ id: 1, name: "Jane" })
 * users.remove.mutate(1)
 * ```
 */
export function useEntity<
  TData,
  TCreate = Partial<TData>,
  TUpdate = Partial<TData>,
  TListParams extends Record<string, unknown> = Record<string, unknown>
>(
  entity: EntityInstance<TData, TCreate, TUpdate, TListParams>
) {
  const queryClient = useQueryClient();
  const config = entity.config;
  const shouldOptimize = config.optimisticUpdates ?? true;

  // List query
  const list = (
    params?: TListParams & PaginationParams,
    options?: Omit<UseQueryOptions<TData[] | ListResponse<TData>>, "queryKey" | "queryFn">
  ) => {
    const queryKey = entity.getListKey(params);
    const fetcher = config.fetcher.list;

    if (!fetcher) {
      throw new Error(`Entity "${config.name}" does not have a list fetcher`);
    }

    return useQuery({
      ...config.defaultQueryOptions,
      ...options,
      queryKey,
      queryFn: () => fetcher(params),
    });
  };

  // Get single entity query
  const get = (
    id: string | number,
    options?: Omit<UseQueryOptions<TData>, "queryKey" | "queryFn">
  ) => {
    const queryKey = entity.getKey(id);
    const fetcher = config.fetcher.get;

    if (!fetcher) {
      throw new Error(`Entity "${config.name}" does not have a get fetcher`);
    }

    return useQuery({
      ...config.defaultQueryOptions,
      ...options,
      queryKey,
      queryFn: () => fetcher(id),
      enabled: options?.enabled !== false && id !== undefined && id !== null,
    });
  };

  // Create mutation
  const create = useMutation({
    ...config.defaultMutationOptions,
    mutationFn: async (data: TCreate) => {
      const fetcher = config.fetcher.create;
      if (!fetcher) {
        throw new Error(`Entity "${config.name}" does not have a create fetcher`);
      }
      return fetcher(data);
    },
    onMutate: shouldOptimize
      ? async (newData) => {
          // Optimistic update
          const createdData = newData as unknown as TData;
          applyOptimisticCreate(entity, createdData, queryClient);
        }
      : undefined,
    onSuccess: (data) => {
      // Add to cache
      const id = (data as TData & { id?: string | number })?.id;
      if (id !== undefined) {
        queryClient.setQueryData(entity.getKey(id), data);
      }

      // Invalidate list queries
      const shouldInvalidate =
        typeof config.invalidateOnMutation === "function"
          ? config.invalidateOnMutation("create")
          : config.invalidateOnMutation ?? true;

      if (shouldInvalidate) {
        invalidateListQueries(entity, queryClient);
      }
    },
    onError: () => {
      // On error, invalidate to refetch
      invalidateListQueries(entity, queryClient);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    ...config.defaultMutationOptions,
    mutationFn: async ({ id, data }: { id: string | number; data: TUpdate }) => {
      const fetcher = config.fetcher.update;
      if (!fetcher) {
        throw new Error(`Entity "${config.name}" does not have an update fetcher`);
      }
      return fetcher(id, data);
    },
    onMutate: shouldOptimize
      ? async ({ id, data }) => {
          // Optimistic update
          applyOptimisticUpdate(entity, id, data as Partial<TData>, queryClient);
        }
      : undefined,
    onSuccess: (data, variables) => {
      // Update cache
      queryClient.setQueryData(entity.getKey(variables.id), data);

      // Invalidate list queries
      const shouldInvalidate =
        typeof config.invalidateOnMutation === "function"
          ? config.invalidateOnMutation("update")
          : config.invalidateOnMutation ?? true;

      if (shouldInvalidate) {
        invalidateListQueries(entity, queryClient);
      }
    },
    onError: (error, variables) => {
      // On error, invalidate to refetch
      invalidateEntityQuery(entity, variables.id, queryClient);
      invalidateListQueries(entity, queryClient);
    },
  });

  // Convenience wrapper for update(id, data) API
  // This allows both update(id, data) and update.mutate(id, data) patterns
  const updateFn = (id: string | number, data: TUpdate) => {
    updateMutation.mutate({ id, data });
  };
  
  const update = Object.assign(updateFn, {
    ...updateMutation,
    mutate: (id: string | number, data: TUpdate) => {
      updateMutation.mutate({ id, data });
    },
    mutateAsync: async (id: string | number, data: TUpdate) => {
      return updateMutation.mutateAsync({ id, data });
    },
  });

  // Remove mutation
  const remove = useMutation({
    ...config.defaultMutationOptions,
    mutationFn: async (id: string | number) => {
      const fetcher = config.fetcher.remove;
      if (!fetcher) {
        throw new Error(`Entity "${config.name}" does not have a remove fetcher`);
      }
      return fetcher(id);
    },
    onMutate: shouldOptimize
      ? async (id) => {
          // Optimistic update
          applyOptimisticRemove(entity, id, queryClient);
        }
      : undefined,
    onSuccess: (_, id) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: entity.getKey(id) });

      // Invalidate list queries
      const shouldInvalidate =
        typeof config.invalidateOnMutation === "function"
          ? config.invalidateOnMutation("remove")
          : config.invalidateOnMutation ?? true;

      if (shouldInvalidate) {
        invalidateListQueries(entity, queryClient);
      }
    },
    onError: (_, id) => {
      // On error, invalidate to refetch
      invalidateEntityQuery(entity, id, queryClient);
      invalidateListQueries(entity, queryClient);
    },
  });

  return {
    list,
    get,
    create,
    update,
    remove: remove,
  };
}
