export type ServerState =
  | "draft" | "quoted" | "provisioning" | "bootstrapping" | "validating"
  | "running" | "stopping" | "stopped" | "starting" | "restarting"
  | "resizing" | "quota_hold" | "degraded" | "failed" | "deleting" | "deleted";

export type ServerOperationState = "pending" | "running" | "succeeded" | "failed" | "canceled";
export type ServerLifecycleAction = "start" | "stop" | "restart" | "delete";
export type ServerQuotaBehavior = "stop" | "use_overage";

export interface ServerQuote {
  id: string;
  token: string;
  account_id: string;
  policy_version: string;
  region: string;
  shape_code: string;
  vcpu_count: string;
  memory_mb: number;
  storage_gb: string;
  public_ipv4_enabled: boolean;
  quota_behavior: ServerQuotaBehavior;
  running_rate_usd_per_second: string;
  stopped_rate_usd_per_second: string;
  running_rate_usd_per_hour: string;
  stopped_rate_usd_per_hour: string;
  running_price_usd_per_730_hours: string;
  stopped_price_usd_per_730_hours: string;
  available_credit_usd: string;
  available_overage_usd: string;
  estimated_runtime_seconds: number | null;
  estimated_credit_runtime_seconds: number | null;
  full_month_fits: boolean;
  created_at: string;
  expires_at: string;
}

export interface ServerOperation {
  id: string;
  server_id: string;
  operation: "create" | ServerLifecycleAction;
  status: ServerOperationState;
  correlation_id: string;
  error_code: string | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Server {
  id: string;
  account_id: string;
  project_ids: string[];
  name: string;
  slug: string;
  region: string;
  shape_id: string | null;
  image_code: string;
  architecture: "arm64" | "amd64";
  vcpu_count: string;
  memory_mb: number;
  status: ServerState;
  desired_state: "running" | "stopped" | "deleted";
  quota_behavior: ServerQuotaBehavior;
  public_ipv4_enabled: boolean;
  price_policy_version: string;
  status_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServerDetail extends Server {
  volumes: Array<Record<string, unknown>>;
  network_interfaces: Array<Record<string, unknown>>;
  lifecycle_operations: ServerOperation[];
  billing: {
    meter: "server_compute_usd";
    gb_hours_affected: false;
    stopped_storage_rate_usd_per_hour: string;
    reserved_ipv4_rate_usd_per_hour: string;
    stopped_rate_usd_per_hour: string;
    storage_while_stopped: "continues_until_deleted";
    ipv4_while_stopped: "continues_while_reserved";
    delete_releases_storage_and_ipv4: true;
  };
}

export interface CreateServerQuoteInput {
  region: string;
  shape_code: string;
  storage_gb: number | string;
  public_ipv4_enabled?: boolean;
  quota_behavior?: ServerQuotaBehavior;
}

export interface CreateServerInput {
  name: string;
  quote_token: string;
  idempotency_key: string;
  image_code?: "autodisc-linux";
}

export interface ServerMutationResult {
  server: ServerDetail;
  operation: ServerOperation;
  idempotent_replay: boolean;
}

export type BucketState =
  | "provisioning" | "active" | "quota_hold" | "deleting" | "deleted" | "failed";

export interface Bucket {
  id: string;
  project_id: string;
  environment_id: string | null;
  name: string;
  slug: string;
  region: string;
  status: BucketState;
  visibility: "private" | "public";
  versioning_enabled: boolean;
  endpoint: string | null;
  logical_bytes: number;
  billable_bytes: number;
  object_count: number;
  storage_price_usd_per_gb_month: string;
  price_policy_version: string;
  status_reason: string | null;
  billing_started_at: string | null;
  last_metered_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BucketCredentials {
  access_key_id: string;
  secret_access_key: string;
  endpoint: string;
  region: string;
  bucket: string;
  reveal: "once";
}

export interface CreateBucketInput {
  name: string;
  region: string;
  idempotency_key: string;
}

export interface BucketCreateResult {
  bucket: Bucket;
  /** Only returned once, on the first successful create request. */
  credentials: BucketCredentials | null;
  idempotent_replay: boolean;
}

export interface BucketUsage {
  logical_bytes: number;
  billable_bytes: number;
  object_count: number;
  included_gb_month: string;
  storage_price_usd_per_gb_month: string;
  last_metered_at: string | null;
}
