declare module "@sun/api" {
  import type { DocumentNode } from "graphql";

  export interface ApiConfig {
    /**
     * The client id sent with authenticated requests.
     */
    clientId?: string;
    /**
     * The shared client secret sent with authenticated requests.
     */
    clientSecret?: string;
    /**
     * The API key sent with requests.
     */
    apiKey?: string;
    /**
     * The cookie name used as a fallback auth token.
     */
    authCookie?: string;
    /**
     * The base URL for generated links.
     */
    appBaseUrl?: string;
  }

  export interface ApiSuccess<T> {
    /**
     * Whether the request succeeded.
     */
    success: true;
    /**
     * The decoded GraphQL data.
     */
    data: T;
  }

  export interface ApiFailure {
    /**
     * Whether the request succeeded.
     */
    success: false;
    /**
     * The error message returned by the API.
     */
    error: string;
    /**
     * The HTTP status code or synthetic failure status.
     */
    statusCode: number;
  }

  export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

  export interface ExecuteDocumentOptions {
    /**
     * Retry delays in milliseconds.
     */
    retries?: number[];
    /**
     * The request timeout in milliseconds.
     */
    timeoutMs?: number;
  }

  /**
   * Stores the API connection settings.
   *
   * @param config the client credentials and base URL
   */
  export function configureApi(config: ApiConfig): void;

  /**
   * Executes a GraphQL document against the Sun API.
   *
   * @param document the GraphQL document to send
   * @param variables the document variables
   * @param authToken an optional auth token
   * @param options retry and timeout settings
   * @return the decoded API response
   */
  export function executeDocument<
    TData = unknown,
    TVariables = Record<string, unknown>,
  >(
    document: DocumentNode,
    variables?: TVariables,
    authToken?: string,
    options?: ExecuteDocumentOptions,
  ): Promise<ApiResponse<TData>>;

  /**
   * Reads a cookie value from a Cookie header.
   *
   * @param cookieHeader the raw Cookie header
   * @param name the cookie name
   * @return the decoded cookie value, or undefined when absent
   */
  export function getCookieValue(
    cookieHeader: string | undefined,
    name: string,
  ): string | undefined;
}
