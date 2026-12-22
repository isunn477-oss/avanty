import { afterEach, describe, expect, it } from "vitest";
import {
  DatabaseUnavailableError,
  withAuthenticatedTransaction,
} from "../db/client.js";

const originalDatabaseUrl = process.env.DATABASE_URL;

afterEach(() => {
  if (originalDatabaseUrl === undefined) {
    delete process.env.DATABASE_URL;
  } else {
    process.env.DATABASE_URL = originalDatabaseUrl;
  }
});

describe("runtime database connection", () => {
  it("fails closed when the runtime database is not configured", async () => {
    delete process.env.DATABASE_URL;

    await expect(
      withAuthenticatedTransaction(
        { userId: "00000000-0000-4000-8000-000000000001" },
        async () => "unreachable",
      ),
    ).rejects.toBeInstanceOf(DatabaseUnavailableError);
  });

  it("rejects malformed principal identifiers before opening a connection", async () => {
    process.env.DATABASE_URL = "";

    await expect(
      withAuthenticatedTransaction({ userId: "not-a-uuid" }, async () => "unreachable"),
    ).rejects.toThrow();
  });
});
