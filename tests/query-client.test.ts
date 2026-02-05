import { describe, it, expect, beforeEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { setDefaultQueryClient, getDefaultQueryClient } from "../src";

describe("query-client (setDefaultQueryClient / getDefaultQueryClient)", () => {
  let client: QueryClient;

  beforeEach(() => {
    client = new QueryClient();
  });

  it("after setDefaultQueryClient, getDefaultQueryClient returns that client", () => {
    setDefaultQueryClient(client);
    expect(getDefaultQueryClient()).toBe(client);
  });

  it("setDefaultQueryClient sets the client returned by getDefaultQueryClient", () => {
    setDefaultQueryClient(client);
    expect(getDefaultQueryClient()).toBe(client);
  });

  it("getDefaultQueryClient returns the most recently set client", () => {
    const client2 = new QueryClient();
    setDefaultQueryClient(client);
    expect(getDefaultQueryClient()).toBe(client);
    setDefaultQueryClient(client2);
    expect(getDefaultQueryClient()).toBe(client2);
  });
});
