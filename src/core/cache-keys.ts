/**
 * Generate a cache key for a list query
 */
export function createListKey(
  prefix: string,
  params?: Record<string, unknown>
): readonly unknown[] {
  const baseKey = [prefix, "list"];
  
  if (!params || Object.keys(params).length === 0) {
    return baseKey;
  }
  
  // Sort params for consistent cache keys
  const sortedParams = Object.keys(params)
    .sort()
    .reduce((acc, key) => {
      const value = params[key];
      if (value !== undefined && value !== null) {
        acc[key] = value;
      }
      return acc;
    }, {} as Record<string, unknown>);
  
  return [...baseKey, sortedParams];
}

/**
 * Generate a cache key for a single entity query
 */
export function createEntityKey(
  prefix: string,
  id: string | number
): readonly unknown[] {
  return [prefix, id];
}
