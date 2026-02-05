import type { QueryClient } from "@tanstack/react-query";
import type { EntityInstance } from "../types";

/**
 * Invalidate list queries for an entity
 */
export function invalidateListQueries<TData, TCreate, TUpdate, TListParams>(
  entity: EntityInstance<TData, TCreate, TUpdate, TListParams>,
  queryClient: QueryClient
): Promise<void> {
  const listKeyPrefix = [entity.config.cacheKeyPrefix ?? entity.config.name, "list"];
  return queryClient.invalidateQueries({ queryKey: listKeyPrefix });
}

/**
 * Invalidate a specific entity query
 */
export function invalidateEntityQuery<TData, TCreate, TUpdate, TListParams>(
  entity: EntityInstance<TData, TCreate, TUpdate, TListParams>,
  id: string | number,
  queryClient: QueryClient
): Promise<void> {
  const key = entity.getKey(id);
  return queryClient.invalidateQueries({ queryKey: key });
}

/**
 * Invalidate all queries for an entity (both list and individual)
 */
export function invalidateAllEntityQueries<TData, TCreate, TUpdate, TListParams>(
  entity: EntityInstance<TData, TCreate, TUpdate, TListParams>,
  queryClient: QueryClient
): Promise<void> {
  const prefix = entity.config.cacheKeyPrefix ?? entity.config.name;
  return queryClient.invalidateQueries({ queryKey: [prefix] });
}
