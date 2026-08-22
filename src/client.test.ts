import { describe, expect, it, vi } from "vitest";

import { Autodisc, AutodiscApiError } from "./client.js";

describe("Autodisc Server SDK", () => {
  it("creates a Server through the project-scoped customer API", async () => {
    const request = vi.fn(async () => new Response(JSON.stringify({
      server: { id: "server-1" },
      operation: { id: "operation-1", status: "pending" },
      idempotent_replay: false,
    }), { status: 202 }));
    const client = new Autodisc({
      apiKey: "adk_test",
      baseUrl: "https://example.test/api/v1/",
      fetch: request,
    });

    const result = await client.servers.create("project/one", {
      name: "API Server",
      quote_token: "signed-quote",
      idempotency_key: "create-1",
    });

    expect(result.operation.status).toBe("pending");
    const [url, init] = request.mock.calls[0]!;
    expect(url).toBe("https://example.test/api/v1/projects/project%2Fone/servers");
    expect(init?.headers).toMatchObject({ "X-API-Key": "adk_test" });
  });

  it("returns structured API errors", async () => {
    const client = new Autodisc({
      apiKey: "adk_test",
      fetch: async () => new Response(
        JSON.stringify({ detail: "Insufficient balance" }),
        { status: 409 },
      ),
    });
    await expect(client.servers.list("project-1")).rejects.toEqual(
      expect.objectContaining<Partial<AutodiscApiError>>({
        status: 409,
        message: "Insufficient balance",
      }),
    );
  });
});
