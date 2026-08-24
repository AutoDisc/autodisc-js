# Autodisc TypeScript SDK

The official TypeScript client for the Autodisc public API.

```sh
npm install @autodisc/sdk
```

```ts
import { Autodisc } from "@autodisc/sdk";

const autodisc = new Autodisc({ apiKey: process.env.AUTODISC_API_KEY! });
const quote = await autodisc.servers.quote("PROJECT_UUID", {
  region: "eu-west2",
  shape_code: "micro-1",
  storage_gb: 10,
  public_ipv4_enabled: true,
});
const created = await autodisc.servers.create("PROJECT_UUID", {
  name: "preview-482",
  quote_token: quote.token,
  idempotency_key: "preview-482",
});
await autodisc.servers.wait("PROJECT_UUID", created.server.id);
```

Managed buckets use the same project-scoped client. Storage is metered from
average resident bytes; repeated uploads and downloads are not themselves
storage usage. The first 1 GB-month per account is included.

```ts
const createdBucket = await autodisc.buckets.create("PROJECT_UUID", {
  name: "uploads",
  region: "fsn1",
  idempotency_key: "uploads-v1",
});

// Save this immediately: secret_access_key is revealed only once.
console.log(createdBucket.credentials);
const usage = await autodisc.buckets.usage("PROJECT_UUID", createdBucket.bucket.id);
```

API keys are sent with `X-API-Key`. The default API base URL is
`https://api.autodisc.xyz/api/v1`; pass `baseUrl` to use another environment.

## Development

```sh
npm ci
npm test
npm run build
```

Requires Node.js 18 or newer. Licensed under MIT.
