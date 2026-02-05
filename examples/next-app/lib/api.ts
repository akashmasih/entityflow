/**
 * REST API client for posts. These fetchers call our Next.js Route Handlers.
 * In production you might use a base URL from env (e.g. process.env.NEXT_PUBLIC_API_URL).
 */

import type { ListResponse } from "entityflow";

export interface Post {
  id: number;
  title: string;
  body: string;
  createdAt: string;
}

export type CreatePostInput = { title: string; body: string };
export type UpdatePostInput = { title?: string; body?: string };

const BASE = "";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? res.statusText);
  }
  return res.json();
}

async function sendJson<T>(url: string, method: string, body?: object): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? res.statusText);
  }
  return res.json();
}

export const postApi = {
  list: async (params?: { page?: number; limit?: number }): Promise<ListResponse<Post>> => {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 5;
    const url = `${BASE}/api/posts?page=${page}&limit=${limit}`;
    return getJson(url);
  },

  get: async (id: number): Promise<Post> => {
    return getJson(`${BASE}/api/posts/${id}`);
  },

  create: async (data: CreatePostInput): Promise<Post> => {
    return sendJson<Post>(`${BASE}/api/posts`, "POST", data);
  },

  update: async (id: number, data: UpdatePostInput): Promise<Post> => {
    return sendJson<Post>(`${BASE}/api/posts/${id}`, "PATCH", data);
  },

  remove: async (id: number): Promise<void> => {
    await sendJson(`${BASE}/api/posts/${id}`, "DELETE");
  },
};
