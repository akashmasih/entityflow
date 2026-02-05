/**
 * Basic usage example for EntityFlow
 * 
 * This demonstrates the core API patterns for using EntityFlow
 * in a React application.
 */

import { defineEntity, useEntity, setDefaultQueryClient } from "../src";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";

// 1. Define your data types
interface User {
  id: number;
  name: string;
  email: string;
}

// 2. Define your API fetchers
const userApi = {
  list: async (params?: { page?: number }) => {
    // Simulate API call
    return {
      data: [
        { id: 1, name: "Alice", email: "alice@example.com" },
        { id: 2, name: "Bob", email: "bob@example.com" },
      ],
      total: 2,
    };
  },
  
  get: async (id: number): Promise<User> => {
    return { id, name: "User", email: "user@example.com" };
  },
  
  create: async (data: { name: string; email: string }): Promise<User> => {
    return { id: Date.now(), ...data };
  },
  
  update: async (id: number, data: Partial<User>): Promise<User> => {
    return { id, name: data.name ?? "User", email: data.email ?? "user@example.com" };
  },
  
  remove: async (id: number): Promise<void> => {
    // Simulate deletion
  },
};

// 3. Define your entity
const userEntity = defineEntity<User>({
  name: "users",
  fetcher: {
    list: userApi.list,
    get: userApi.get,
    create: userApi.create,
    update: userApi.update,
    remove: userApi.remove,
  },
});

// 4. Set up QueryClient (in your app root)
const queryClient = new QueryClient();
setDefaultQueryClient(queryClient);

// 5. Use in components
function UserList() {
  const users = useEntity(userEntity);
  
  // List query
  const { data, isLoading } = users.list({ page: 1 });
  
  // Get single user
  const { data: user } = users.get(1);
  
  // Mutations
  const handleCreate = () => {
    users.create.mutate({
      name: "New User",
      email: "new@example.com",
    });
  };
  
  const handleUpdate = (id: number) => {
    // Direct call pattern: update(id, data)
    users.update(id, { name: "Updated Name" });
    
    // Or use mutation pattern: update.mutate(id, data)
    // users.update.mutate(id, { name: "Updated Name" });
  };
  
  const handleDelete = (id: number) => {
    users.remove.mutate(id);
  };
  
  if (isLoading) return <div>Loading...</div>;
  
  return (
    <div>
      <button onClick={handleCreate}>Add User</button>
      {data?.data.map((user) => (
        <div key={user.id}>
          <span>{user.name}</span>
          <button onClick={() => handleUpdate(user.id)}>Edit</button>
          <button onClick={() => handleDelete(user.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}

// App component
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserList />
    </QueryClientProvider>
  );
}
