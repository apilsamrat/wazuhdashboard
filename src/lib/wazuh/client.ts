import { getWazuhConfig } from '../config/env';
import { getWazuhDispatcher, getWazuhToken, invalidateWazuhToken } from './auth';
import { WazuhApiError, WazuhAuthError, WazuhConnectionError } from './errors';
import type { WazuhApiResponse } from './types/common';

export interface WazuhRequestOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
  params?: Record<string, string | number | boolean | undefined>;
  retryOnAuthFailure?: boolean;
}

export class WazuhClient {
  private static instance: WazuhClient | null = null;

  public static getInstance(): WazuhClient {
    if (!WazuhClient.instance) {
      WazuhClient.instance = new WazuhClient();
    }
    return WazuhClient.instance;
  }

  /**
   * Builds the full request URL with query parameters.
   */
  private buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
    const config = getWazuhConfig();
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = new URL(`${config.apiUrl}${cleanEndpoint}`);

    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          url.searchParams.append(key, String(val));
        }
      });
    }

    return url.toString();
  }

  /**
   * Internal executor for Wazuh API requests.
   */
  private async execute<T>(
    endpoint: string,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    body?: unknown,
    options: WazuhRequestOptions = {}
  ): Promise<T> {
    const config = getWazuhConfig();
    const targetUrl = this.buildUrl(endpoint, options.params);
    const dispatcher = getWazuhDispatcher();

    const token = await getWazuhToken();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

    // Support caller-provided abort signal if provided
    if (options.signal) {
      options.signal.addEventListener('abort', () => controller.abort());
    }

    console.log(`[WazuhClient] → [${method}] ${targetUrl}${body ? ` with payload ${JSON.stringify(body)}` : ''}`);

    try {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...options.headers,
      };

      const response = await fetch(targetUrl, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        // @ts-expect-error Node.js undici dispatcher option
        dispatcher,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Handle 401 Unauthorized: token may have been revoked or expired on the manager
      if (response.status === 401 && options.retryOnAuthFailure !== false) {
        console.warn(`[WazuhClient] ⚠ Token rejected (401) for [${method}] ${targetUrl}. Refreshing token and retrying...`);
        invalidateWazuhToken();
        // Retry once with a freshly negotiated token
        return await this.execute<T>(endpoint, method, body, {
          ...options,
          retryOnAuthFailure: false,
        });
      }

      const responseText = await response.text();
      let parsedJson: WazuhApiResponse<T> | null = null;

      try {
        parsedJson = responseText ? (JSON.parse(responseText) as WazuhApiResponse<T>) : null;
      } catch {
        // Response was not JSON
      }

      if (!response.ok) {
        const errorDetail =
          parsedJson?.detail ||
          parsedJson?.message ||
          parsedJson?.title ||
          `Wazuh API request failed with status code ${response.status} (${response.statusText})`;
        const wazuhErrorCode = parsedJson?.error;

        console.error(`[WazuhClient] ✗ [${method}] ${targetUrl} [HTTP ${response.status}]: ${errorDetail}`, parsedJson || responseText);

        if (response.status === 401 || response.status === 403) {
          throw new WazuhAuthError(errorDetail, response.status);
        }

        throw new WazuhApiError(errorDetail, response.status, wazuhErrorCode, parsedJson?.remediation);
      }

      if (!parsedJson) {
        console.error(`[WazuhClient] ✗ [${method}] ${targetUrl} returned empty/non-JSON response:`, responseText);
        throw new WazuhApiError('Wazuh API returned an empty or unparseable response.', 500);
      }

      // Check if Wazuh envelope indicates an error
      if (typeof parsedJson.error === 'number' && parsedJson.error !== 0) {
        let errorDetail = parsedJson.detail || parsedJson.message || `Wazuh returned error code ${parsedJson.error}`;
        const dataObj = parsedJson.data as { failed_items?: Array<{ error?: { message?: string } }> } | undefined;
        if (dataObj?.failed_items?.[0]?.error?.message) {
          errorDetail = `${errorDetail}: ${dataObj.failed_items[0].error.message}`;
        }
        console.error(`[WazuhClient] ✗ [${method}] ${targetUrl} envelope error (${parsedJson.error}): ${errorDetail}`);
        throw new WazuhApiError(
          errorDetail,
          response.status,
          parsedJson.error,
          parsedJson.remediation
        );
      }

      console.log(`[WazuhClient] ✓ [${method}] ${targetUrl} [HTTP ${response.status}] Success`);
      return parsedJson.data;
    } catch (error) {
      clearTimeout(timeoutId);
      console.error(`[WazuhClient] ✗ [${method}] ${targetUrl} execution failed:`, error instanceof Error ? error.message : error);

      if (error instanceof WazuhApiError || error instanceof WazuhAuthError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new WazuhConnectionError(`Request timed out after ${config.timeoutMs}ms for ${endpoint}`);
      }

      throw new WazuhConnectionError(
        `Failed to communicate with Wazuh Manager on endpoint ${endpoint}`,
        error
      );
    }
  }

  public async get<T>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>,
    options?: WazuhRequestOptions
  ): Promise<T> {
    return this.execute<T>(endpoint, 'GET', undefined, { ...options, params });
  }

  public async post<T>(
    endpoint: string,
    body?: unknown,
    options?: WazuhRequestOptions
  ): Promise<T> {
    return this.execute<T>(endpoint, 'POST', body, options);
  }

  public async put<T>(
    endpoint: string,
    body?: unknown,
    options?: WazuhRequestOptions
  ): Promise<T> {
    return this.execute<T>(endpoint, 'PUT', body, options);
  }

  public async delete<T>(
    endpoint: string,
    options?: WazuhRequestOptions
  ): Promise<T> {
    return this.execute<T>(endpoint, 'DELETE', undefined, options);
  }
}

export const wazuhClient = WazuhClient.getInstance();
