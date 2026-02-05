/**
 * EntityFlow - React-first data orchestration library built on TanStack Query
 * 
 * @packageDocumentation
 */

// Core exports
export { defineEntity } from "./entity/define-entity";
export { setDefaultQueryClient, getDefaultQueryClient } from "./core/query-client";

// Hook exports
export { useEntity } from "./hooks/use-entity";

// Type exports
export type {
  EntityConfig,
  EntityInstance,
  EntityFetchers,
  PaginationParams,
  ListResponse,
} from "./types";
