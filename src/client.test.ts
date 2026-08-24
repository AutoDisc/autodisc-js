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

describe("Autodisc Bucket SDK", () => {
  it("creates a bucket and preserves one-time S3 credentials", async () => {
    const request = vi.fn(async () => new Response(JSON.stringify({
      bucket: { id: "bucket-1", status: "active" },
      credentials: {
        access_key_id: "access",
        secret_access_key: "secret",
        endpoint: "https://fsn1.example.test",
        region: "fsn1",
        bucket: "physical-bucket",
        reveal: "once",
      },
      idempotent_replay: false,
    }), { status: 201 }));
    const client = new Autodisc({
      apiKey: "adk_test",
      baseUrl: "https://example.test/api/v1",
      fetch: request,
    });

    const created = await client.buckets.create("project/one", {
      name: "Uploads",
      region: "fsn1",
      idempotency_key: "uploads-create-1",
    });

    expect(created.credentials?.reveal).toBe("once");
    expect(request).toHaveBeenCalledWith(
      "https://example.test/api/v1/projects/project%2Fone/buckets",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("reads usage independently from cumulative ingress and egress", async () => {
    const client = new Autodisc({
      apiKey: "adk_test",
      fetch: async () => new Response(JSON.stringify({
        logical_bytes: 1_000_000_000,
        billable_bytes: 1_000_000_000,
        object_count: 4,
        included_gb_month: "1",
        storage_price_usd_per_gb_month: "0.014",
        last_metered_at: "2026-08-24T12:00:00Z",
      })),
    });

    expect((await client.buckets.usage("project-1", "bucket-1")).object_count).toBe(4);
  });
});
