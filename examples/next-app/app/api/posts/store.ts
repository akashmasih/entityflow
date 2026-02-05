/**
 * In-memory store for the example app.
 * In a real app this would be a database. We use a module-level array
 * so it persists across API route invocations in the same Node process.
 */

export interface Post {
  id: number;
  title: string;
  body: string;
  createdAt: string;
}

const posts: Post[] = [
  {
    id: 1,
    title: "First post",
    body: "This is the first post. EntityFlow + React Query make CRUD simple.",
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: "Second post",
    body: "Pagination and optimistic updates work out of the box.",
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    title: "Third post",
    body: "No UI library required — just HTML and CSS.",
    createdAt: new Date().toISOString(),
  },
];

let nextId = 4;

export function getPosts(): Post[] {
  return [...posts];
}

export function getPost(id: number): Post | undefined {
  return posts.find((p) => p.id === id);
}

export function addPost(input: { title: string; body: string }): Post {
  const post: Post = {
    id: nextId++,
    title: input.title,
    body: input.body,
    createdAt: new Date().toISOString(),
  };
  posts.push(post);
  return post;
}

export function updatePost(
  id: number,
  input: { title?: string; body?: string }
): Post | undefined {
  const index = posts.findIndex((p) => p.id === id);
  if (index === -1) return undefined;
  posts[index] = { ...posts[index], ...input };
  return posts[index];
}

export function removePost(id: number): boolean {
  const index = posts.findIndex((p) => p.id === id);
  if (index === -1) return false;
  posts.splice(index, 1);
  return true;
}

/** Paginate array by page (1-based) and limit */
export function paginate<T>(
  items: T[],
  page: number,
  limit: number
): { data: T[]; total: number; page: number; limit: number; hasMore: boolean } {
  const start = (page - 1) * limit;
  const data = items.slice(start, start + limit);
  return {
    data,
    total: items.length,
    page,
    limit,
    hasMore: start + data.length < items.length,
  };
}
