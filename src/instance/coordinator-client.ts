import type {
  LeaseRequest,
  LeaseResponse,
  LeaseStatus,
} from "./lease-store.js";

export interface CoordinatorClientOptions {
  /**
   * The coordinator base URL.
   */
  baseUrl: string;
  /**
   * The shared secret sent as a bearer token.
   */
  token: string;
  /**
   * An optional fetch implementation for tests.
   */
  fetch?: typeof fetch;
  /**
   * The request timeout in milliseconds.
   */
  timeoutMs?: number;
}

/**
 * The default request timeout in milliseconds.
 */
const DEFAULT_TIMEOUT_MS = 5_000;

/**
 * Checks whether a value is a lease status returned by the coordinator.
 *
 * @param status the raw status value
 * @return whether the value is a known lease status
 */
function isLeaseStatus(status: unknown): status is LeaseStatus {
  return (
    status === "leader" ||
    status === "standby" ||
    status === "pending" ||
    status === "revoked"
  );
}

/**
 * Sends lease requests to the coordinator.
 */
export class CoordinatorClient {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  /**
   * Creates a client for the coordinator lease routes.
   *
   * @param options the coordinator URL, secret, fetch and timeout
   */
  constructor(options: CoordinatorClientOptions) {
    const baseUrl = options.baseUrl.replace(/\/+$/, "");
    if (!baseUrl) {
      throw new Error("Coordinator URL is not set");
    }
    if (!options.token) {
      throw new Error("Coordinator secret is not set");
    }
    this.baseUrl = baseUrl;
    this.token = options.token;
    this.fetchImpl = options.fetch ?? fetch;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  /**
   * Requests the lease for an instance.
   *
   * @param request the instance asking for the lease
   * @return the coordinator's lease response
   */
  async acquire(request: LeaseRequest): Promise<LeaseResponse> {
    return this.requestLease("/lease/acquire", request);
  }

  /**
   * Extends the lease for the current holder.
   *
   * @param request the instance renewing the lease
   * @return the coordinator's lease response
   */
  async renew(request: LeaseRequest): Promise<LeaseResponse> {
    return this.requestLease("/lease/renew", request);
  }

  /**
   * Releases the lease or cancels a pending takeover.
   *
   * @param request the instance giving up its claim
   */
  async release(request: LeaseRequest): Promise<void> {
    await this.post("/lease/release", request);
  }

  /**
   * Sends a lease request and validates the response status.
   *
   * @param path the coordinator route path
   * @param request the lease request body
   * @return the validated lease response
   */
  private async requestLease(
    path: string,
    request: LeaseRequest,
  ): Promise<LeaseResponse> {
    const body = await this.post(path, request);
    if (
      typeof body !== "object" ||
      body === null ||
      !isLeaseStatus((body as { status?: unknown }).status)
    ) {
      throw new Error("Coordinator returned an invalid lease response");
    }
    return body as LeaseResponse;
  }

  /**
   * Posts a request to the coordinator with authentication.
   *
   * @param path the coordinator route path
   * @param request the lease request body
   * @return the decoded JSON response
   */
  private async post(path: string, request: LeaseRequest): Promise<unknown> {
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!response.ok) {
      throw new Error(`Coordinator returned HTTP ${response.status}`);
    }
    return response.json();
  }
}
