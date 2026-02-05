# EntityFlow

**Domain-level data layer for React and TanStack Query.**

---

## The problem

With React Query you get robust caching and request lifecycle—but every resource repeats the same wiring: defining query keys, passing them to `useQuery` / `useMutation`, invalidating the right caches after mutations, and optionally adding optimistic updates. Do this across many entities and you end up with boilerplate, inconsistent key shapes, and easy-to-miss invalidations.

You want a single place to say “this is the users resource; here are its endpoints” and then in components call something like `users.list()`, `users.get(id)`, `users.update(id, data)` without touching keys or invalidation by hand.

## Why EntityFlow

React Query doesn’t prescribe a resource/entity layer. RTK Query does, but it’s tied to Redux. EntityFlow fills the gap: a small, React-Query-native abstraction that gives you **one entity definition** and **consistent CRUD + cache behavior** (keys, invalidation, optimistic updates) so you can move fast without giving up control. It’s a thin wrapper; you can still pass through any React Query options when you need to.

---

## Quick Start (5 minutes)

**1. Install**

```bash
pnpm add entityflow @tanstack/react-query
```

**2. Set a default QueryClient (e.g. in app root)**

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setDefaultQueryClient } from "entityflow";

const queryClient = new QueryClient();
setDefaultQueryClient(queryClient);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* your app */}
    </QueryClientProvider>
  );
}
```

**3. Define fetchers and entity**

```ts
// api/users.ts
export const userApi = {
  list: async (params?: { page?: number }) => {
    const res = await fetch(`/api/users?page=${params?.page ?? 1}`);
    return res.json(); // { data: User[], total?: number } or User[]
  },
  get: async (id: number) => {
    const res = await fetch(`/api/users/${id}`);
    return res.json();
  },
  create: async (data: { name: string; email: string }) => {
    const res = await fetch("/api/users", { method: "POST", body: JSON.stringify(data) });
    return res.json();
  },
  update: async (id: number, data: { name?: string; email?: string }) => {
    const res = await fetch(`/api/users/${id}`, { method: "PATCH", body: JSON.stringify(data) });
    return res.json();
  },
  remove: async (id: number) => {
    await fetch(`/api/users/${id}`, { method: "DELETE" });
  },
};
```

```ts
// entities/user-entity.ts
import { defineEntity } from "entityflow";
import { userApi } from "../api/users";

export interface User {
  id: number;
  name: string;
  email: string;
}

export const userEntity = defineEntity<User>({
  name: "users",
  fetcher: {
    list: userApi.list,
    get: userApi.get,
    create: userApi.create,
    update: userApi.update,
    remove: userApi.remove,
  },
});
```

**4. Use in components**

```tsx
import { useEntity } from "entityflow";
import { userEntity } from "../entities/user-entity";

export function UserList() {
  const users = useEntity(userEntity);
  const { data, isLoading, error } = users.list({ page: 1 });

  const handleCreate = () => {
    users.create.mutate({ name: "Jane", email: "jane@example.com" });
  };

  const handleUpdate = (id: number) => {
    users.update(id, { name: "Jane Doe" });
  };

  const handleRemove = (id: number) => {
    users.remove.mutate(id);
  };

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  const items = Array.isArray(data) ? data : data?.data ?? [];
  return (
    <div>
      <button onClick={handleCreate}>Add</button>
      {items.map((user) => (
        <div key={user.id}>
          {user.name}
          <button onClick={() => handleUpdate(user.id)}>Edit</button>
          <button onClick={() => handleRemove(user.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}
```

---

## Core concepts

- **Entity** — A named resource (e.g. `users`) with a single definition: name + fetchers for list/get/create/update/remove. You define it once with `defineEntity(...)`.
- **CRUD** — The hook `useEntity(entity)` exposes:
  - `list(params?, options?)` — list query (params can include `page`, `limit`, or custom filters).
  - `get(id, options?)` — single-item query.
  - `create`, `update`, `remove` — mutations; `update` can be called as `update(id, data)` or `update.mutate(id, data)`.
- **Cache** — EntityFlow derives query keys from the entity name and params/id. On create/update/remove it invalidates list (and optionally the single-item cache) so the next read is fresh. Optimistic updates are on by default and can be turned off per entity.

---

## Basic usage example

```tsx
function UserProfile({ id }: { id: number }) {
  const users = useEntity(userEntity);
  const { data: user, isLoading } = users.get(id);

  if (isLoading || !user) return null;
  return <div>{user.name} — {user.email}</div>;
}
```

---

## Advanced example: pagination + mutation

```tsx
function UserTable() {
  const users = useEntity(userEntity);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isPreviousData } = users.list(
    { page, limit: 10 },
    { keepPreviousData: true }
  );

  const list = Array.isArray(data) ? data : data?.data ?? [];
  const total = Array.isArray(data) ? list.length : (data?.total ?? 0);
  const hasMore = list.length === 10;

  const createUser = users.create;
  const handleCreate = () => {
    createUser.mutate({ name: "New", email: "new@example.com" });
  };

  return (
    <div>
      <button onClick={handleCreate} disabled={createUser.isPending}>
        Add user
      </button>
      {isLoading ? (
        <div>Loading...</div>
      ) : (
        <>
          {list.map((user) => (
            <div key={user.id}>
              {user.name}
              <button onClick={() => users.update(user.id, { name: "Updated" })}>
                Update
              </button>
            </div>
          ))}
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <span>Page {page}</span>
          <button
            disabled={!hasMore || isFetching}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </>
      )}
    </div>
  );
}
```

---

## Comparison with alternatives

| | **React Query alone** | **RTK Query** | **EntityFlow** |
|---|----------------------|---------------|----------------|
| Resource/entity abstraction | You build it | Built-in (slices/endpoints) | Built-in (defineEntity) |
| Cache keys | You define and pass | Generated from endpoint + args | Generated from entity + params/id |
| Invalidation | Manual (invalidateQueries) | Automatic per tag/endpoint | Automatic per entity (configurable) |
| Optimistic updates | You implement | You implement | Default on, optional off |
| Redux | No | Yes (required) | No |
| Backend | Any | Any (often REST) | Any (REST, GraphQL, custom) |
| Learning curve | Low | Medium (Redux) | Low if you know React Query |

Use EntityFlow when you want a small, React-Query-centric way to group CRUD by resource and get consistent keys and invalidation without adopting Redux or rolling your own layer.

---

## FAQ

**SSR / Next.js**  
EntityFlow doesn’t touch the network. Your fetchers run in the same environment as your app (server or client). Use React Query’s existing SSR patterns (e.g. prefetch in `getServerSideProps` or in a server component, then hydrate with the same `QueryClient`). You can prefetch by calling your fetchers and then `queryClient.setQueryData(entity.getListKey(params), data)` (or the equivalent for `get(id)`).

**Escape hatches**  
`list` and `get` accept an optional second argument: React Query’s `UseQueryOptions` (minus `queryKey`/`queryFn`). Mutations expose the full mutation object (e.g. `users.create.mutate`, `users.create.mutateAsync`, `users.create.reset`). You can also pass a custom `queryClient` per entity and use `defaultQueryOptions` / `defaultMutationOptions` on the entity config.

**Customization**  
- **Optimistic updates:** set `optimisticUpdates: false` on the entity config to disable.
- **Invalidation:** set `invalidateOnMutation: false` to never invalidate, or pass a function `(type: 'create' | 'update' | 'remove') => boolean` to decide per mutation type.
- **Keys:** use `cacheKeyPrefix` in the entity config if you need a different key namespace.
- **Per-entity client:** pass `queryClient` in the entity config (useful for tests or multiple clients).

---

## Stability and roadmap

- **Current:** Stable enough for production use. API is small and we avoid breaking changes; any future breaking change will be called out and versioned.
- **Roadmap:** Possible additions (without commitment): optional helpers for infinite list keys, and more docs for Next.js App Router and hydration. No plans for UI components or built-in backend adapters; the library stays a thin data layer on top of React Query.

---

## License

MIT
