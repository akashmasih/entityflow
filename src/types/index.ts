import type { QueryClient, UseQueryOptions, UseMutationOptions } from "@tanstack/react-query";

/**
 * Pagination parameters for list queries
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  offset?: number;
}

/**
 * Standard list response with pagination metadata
 */
export interface ListResponse<T> {
  data: T[];
  total?: number;
  page?: number;
  limit?: number;
  hasMore?: boolean;
}

/**
 * Fetcher functions for CRUD operations
 */
export interface EntityFetchers<TData, TCreate = Partial<TData>, TUpdate = Partial<TData>> {
  /**
   * Fetch a list of entities
   */
  list?: (params?: PaginationParams & Record<string, unknown>) => Promise<ListResponse<TData>> | Promise<TData[]>;
  
  /**
   * Fetch a single entity by ID
   */
  get?: (id: string | number) => Promise<TData>;
  
  /**
   * Create a new entity
   */
  create?: (data: TCreate) => Promise<TData>;
  
  /**
   * Update an existing entity
   */
  update?: (id: string | number, data: TUpdate) => Promise<TData>;
  
  /**
   * Remove an entity
   */
  remove?: (id: string | number) => Promise<void> | Promise<TData>;
}

/**
 * Configuration for entity definition
 */
export interface EntityConfig<
  TData,
  TCreate = Partial<TData>,
  TUpdate = Partial<TData>,
  TListParams extends Record<string, unknown> = Record<string, unknown>
> {
  /**
   * Unique name for the entity (used for cache key generation)
   */
  name: string;
  
  /**
   * Fetcher functions for CRUD operations
   */
  fetcher: EntityFetchers<TData, TCreate, TUpdate>;
  
  /**
   * Optional query client instance (defaults to default QueryClient)
   */
  queryClient?: QueryClient;
  
  /**
   * Custom cache key prefix (defaults to entity name)
   */
  cacheKeyPrefix?: string;
  
  /**
   * Default query options applied to all queries
   */
  defaultQueryOptions?: Omit<UseQueryOptions<TData | TData[]>, "queryKey" | "queryFn">;
  
  /**
   * Default mutation options applied to all mutations
   */
  defaultMutationOptions?: Omit<UseMutationOptions<TData, Error, unknown>, "mutationFn">;
  
  /**
   * Enable optimistic updates for mutations (default: true)
   */
  optimisticUpdates?: boolean;
  
  /**
   * Custom cache invalidation strategy
   */
  invalidateOnMutation?: boolean | ((mutationType: "create" | "update" | "remove") => boolean);
}

/**
 * Entity instance with CRUD methods
 */
export interface EntityInstance<
  TData,
  TCreate = Partial<TData>,
  TUpdate = Partial<TData>,
  TListParams extends Record<string, unknown> = Record<string, unknown>
> {
  /**
   * Entity configuration
   */
  readonly config: EntityConfig<TData, TCreate, TUpdate, TListParams>;
  
  /**
   * Generate cache key for list query
   */
  getListKey: (params?: TListParams & PaginationParams) => readonly unknown[];
  
  /**
   * Generate cache key for single entity query
   */
  getKey: (id: string | number) => readonly unknown[];
  
  /**
   * Get query client instance
   */
  getQueryClient: () => QueryClient;
}
