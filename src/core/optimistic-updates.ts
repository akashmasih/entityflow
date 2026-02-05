import type { QueryClient } from "@tanstack/react-query";
import type { EntityInstance, PaginationParams } from "../types";

/**
 * Apply optimistic update to cache for update mutation
 */
export function applyOptimisticUpdate<TData, TCreate, TUpdate, TListParams>(
  entity: EntityInstance<TData, TCreate, TUpdate, TListParams>,
  id: string | number,
  updateData: Partial<TData>,
  queryClient: QueryClient
): void {
  const entityKey = entity.getKey(id);
  
  queryClient.setQueryData<TData>(entityKey, (oldData) => {
    if (!oldData) return oldData;
    return { ...oldData, ...updateData };
  });
  
  // Also update in list queries
  const listKeyPrefix = [entity.config.cacheKeyPrefix ?? entity.config.name, "list"];
  queryClient.setQueriesData<TData[] | { data: TData[] }>(
    { queryKey: listKeyPrefix },
    (oldData) => {
      if (!oldData) return oldData;
      
      // Handle both array and ListResponse formats
      if (Array.isArray(oldData)) {
        return oldData.map((item: TData) => {
          // Assume items have an id field
          const itemId = (item as TData & { id?: string | number })?.id;
          return itemId === id ? { ...item, ...updateData } : item;
        });
      }
      
      // Handle ListResponse format
      if (oldData && typeof oldData === "object" && "data" in oldData) {
        const response = oldData as { data: TData[] };
        return {
          ...response,
          data: response.data.map((item: TData) => {
            const itemId = (item as TData & { id?: string | number })?.id;
            return itemId === id ? { ...item, ...updateData } : item;
          }),
        };
      }
      
      return oldData;
    }
  );
}

/**
 * Apply optimistic create to cache
 */
export function applyOptimisticCreate<TData, TCreate, TUpdate, TListParams>(
  entity: EntityInstance<TData, TCreate, TUpdate, TListParams>,
  newData: TData,
  queryClient: QueryClient
): void {
  const listKeyPrefix = [entity.config.cacheKeyPrefix ?? entity.config.name, "list"];
  
  queryClient.setQueriesData<TData[] | { data: TData[] }>(
    { queryKey: listKeyPrefix },
    (oldData) => {
      if (!oldData) {
        // If no existing data, create new array
        return Array.isArray(oldData) ? [newData] : { data: [newData] };
      }
      
      // Handle array format
      if (Array.isArray(oldData)) {
        return [newData, ...oldData];
      }
      
      // Handle ListResponse format
      if (oldData && typeof oldData === "object" && "data" in oldData) {
        const response = oldData as { data: TData[] };
        return {
          ...response,
          data: [newData, ...response.data],
        };
      }
      
      return oldData;
    }
  );
}

/**
 * Apply optimistic remove from cache
 */
export function applyOptimisticRemove<TData, TCreate, TUpdate, TListParams>(
  entity: EntityInstance<TData, TCreate, TUpdate, TListParams>,
  id: string | number,
  queryClient: QueryClient
): void {
  const entityKey = entity.getKey(id);
  
  // Remove from individual query
  queryClient.removeQueries({ queryKey: entityKey });
  
  // Remove from list queries
  const listKeyPrefix = [entity.config.cacheKeyPrefix ?? entity.config.name, "list"];
  queryClient.setQueriesData<TData[] | { data: TData[] }>(
    { queryKey: listKeyPrefix },
    (oldData) => {
      if (!oldData) return oldData;
      
      // Handle array format
      if (Array.isArray(oldData)) {
        return oldData.filter((item: TData) => {
          const itemId = (item as TData & { id?: string | number })?.id;
          return itemId !== id;
        });
      }
      
      // Handle ListResponse format
      if (oldData && typeof oldData === "object" && "data" in oldData) {
        const response = oldData as { data: TData[] };
        return {
          ...response,
          data: response.data.filter((item: TData) => {
            const itemId = (item as TData & { id?: string | number })?.id;
            return itemId !== id;
          }),
        };
      }
      
      return oldData;
    }
  );
}
