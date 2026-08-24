import type {
  CreateServerInput,
  CreateServerQuoteInput,
  Server,
  ServerDetail,
  ServerLifecycleAction,
  ServerMutationResult,
  ServerQuote,
  Bucket,
  BucketCreateResult,
  BucketUsage,
  CreateBucketInput,
} from "./types.js";

export interface AutodiscClientOptions {
  apiKey: string;
  baseUrl?: string;
  fetch?: typeof globalThis.fetch;
}

export class AutodiscApiError extends Error {
  constructor(readonly status: number, readonly body: unknown, message: string) {
    super(message);
    this.name = "AutodiscApiError";
  }
}

const projectPath = (projectId: string) =>
  `/projects/${encodeURIComponent(projectId)}/servers`;
const bucketPath = (projectId: string) =>
  `/projects/${encodeURIComponent(projectId)}/buckets`;

export class Autodisc {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly requestFetch: typeof globalThis.fetch;

  constructor(options: AutodiscClientOptions) {
    if (!options.apiKey.trim()) throw new Error("Autodisc apiKey is required");
    this.apiKey = options.apiKey.trim();
    this.baseUrl = (options.baseUrl ?? "https://api.autodisc.xyz/api/v1").replace(/\/+$/, "");
    this.requestFetch = options.fetch ?? globalThis.fetch;
    if (!this.requestFetch) throw new Error("A Fetch API implementation is required");
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await this.requestFetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        "X-API-Key": this.apiKey,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });
    const text = await response.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        body = text;
      }
    }
    if (!response.ok) {
      const detail = body && typeof body === "object" && "detail" in body
        ? String((body as { detail?: unknown }).detail)
        : `Autodisc API request failed (${response.status})`;
      throw new AutodiscApiError(response.status, body, detail);
    }
    return body as T;
  }

  readonly servers = {
    list: (projectId: string) => this.request<Server[]>(projectPath(projectId)),
    get: (projectId: string, serverId: string) =>
      this.request<ServerDetail>(`${projectPath(projectId)}/${encodeURIComponent(serverId)}`),
    quote: (projectId: string, input: CreateServerQuoteInput) =>
      this.request<ServerQuote>(`${projectPath(projectId)}/quotes`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    create: (projectId: string, input: CreateServerInput) =>
      this.request<ServerMutationResult>(projectPath(projectId), {
        method: "POST",
        body: JSON.stringify(input),
      }),
    lifecycle: (
      projectId: string,
      serverId: string,
      action: ServerLifecycleAction,
      idempotencyKey: string,
    ) => this.request<ServerMutationResult>(
      `${projectPath(projectId)}/${encodeURIComponent(serverId)}/lifecycle`,
      {
        method: "POST",
        body: JSON.stringify({ action, idempotency_key: idempotencyKey }),
      },
    ),
    wait: async (
      projectId: string,
      serverId: string,
      options: { intervalMs?: number; timeoutMs?: number; signal?: AbortSignal } = {},
    ) => {
      const intervalMs = options.intervalMs ?? 2_000;
      const deadline = Date.now() + (options.timeoutMs ?? 300_000);
      while (true) {
        options.signal?.throwIfAborted();
        const server = await this.servers.get(projectId, serverId);
        const operation = server.lifecycle_operations[0];
        if (!operation || ["succeeded", "failed", "canceled"].includes(operation.status)) {
          return server;
        }
        if (Date.now() >= deadline) throw new Error(`Timed out waiting for Server ${serverId}`);
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, intervalMs);
          options.signal?.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(options.signal?.reason ?? new Error("Aborted"));
          }, { once: true });
        });
      }
    },
  };

  readonly buckets = {
    list: (projectId: string) => this.request<Bucket[]>(bucketPath(projectId)),
    get: (projectId: string, bucketId: string) =>
      this.request<Bucket>(`${bucketPath(projectId)}/${encodeURIComponent(bucketId)}`),
    create: (projectId: string, input: CreateBucketInput) =>
      this.request<BucketCreateResult>(bucketPath(projectId), {
        method: "POST",
        body: JSON.stringify(input),
      }),
    usage: (projectId: string, bucketId: string) =>
      this.request<BucketUsage>(
        `${bucketPath(projectId)}/${encodeURIComponent(bucketId)}/usage`,
      ),
    delete: (projectId: string, bucketId: string) =>
      this.request<void>(`${bucketPath(projectId)}/${encodeURIComponent(bucketId)}`, {
        method: "DELETE",
      }),
  };
}
