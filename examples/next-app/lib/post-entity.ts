/**
 * Entity definition for posts. One place to configure the "posts" resource:
 * name, fetchers, and optional defaults (e.g. optimistic updates on by default).
 */

import { defineEntity } from "entityflow";
import { postApi, type Post, type CreatePostInput, type UpdatePostInput } from "./api";

export type { Post, CreatePostInput, UpdatePostInput };

export const postEntity = defineEntity<Post, CreatePostInput, UpdatePostInput>({
  name: "posts",
  fetcher: {
    list: postApi.list,
    get: postApi.get,
    create: postApi.create,
    update: postApi.update,
    remove: postApi.remove,
  },
  // Optimistic updates are enabled by default; we keep them on for delete/update
  optimisticUpdates: true,
});
