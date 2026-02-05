import type { QueryClient } from "@tanstack/react-query";
import type {
  EntityConfig,
  EntityInstance,
  PaginationParams,
} from "../types";
import { getDefaultQueryClient } from "../core/query-client";
import { createListKey, createEntityKey } from "../core/cache-keys";

/**
 * Define an entity with CRUD operations
 * 
 * @example
 * ```ts
 * const userEntity = defineEntity({
 *   name: "users",
 *   fetcher: {
 *     list: api.users.list,
 *     get: api.users.get,
 *     create: api.users.create,
 *     update: api.users.update,
 *     remove: api.users.remove,
 *   },
 * })
 * ```
 */
export function defineEntity<
  TData,
  TCreate = Partial<TData>,
  TUpdate = Partial<TData>,
  TListParams extends Record<string, unknown> = Record<string, unknown>
>(
  config: EntityConfig<TData, TCreate, TUpdate, TListParams>
): EntityInstance<TData, TCreate, TUpdate, TListParams> {
  const cacheKeyPrefix = config.cacheKeyPrefix ?? config.name;
  const queryClient = config.queryClient ?? getDefaultQueryClient();

  const instance: EntityInstance<TData, TCreate, TUpdate, TListParams> = {
    config: {
      ...config,
      cacheKeyPrefix,
      optimisticUpdates: config.optimisticUpdates ?? true,
      invalidateOnMutation: config.invalidateOnMutation ?? true,
    },

    getListKey: (params?: TListParams & PaginationParams) => {
      return createListKey(cacheKeyPrefix, params);
    },

    getKey: (id: string | number) => {
      return createEntityKey(cacheKeyPrefix, id);
    },

    getQueryClient: () => queryClient,
  };

  return instance;
}
