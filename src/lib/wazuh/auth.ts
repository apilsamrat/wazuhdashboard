import { Agent } from 'undici';
import { getWazuhConfig } from '../config/env';
import { WAZUH_ENDPOINTS } from './endpoints';
import { WazuhAuthError, WazuhConnectionError } from './errors';
import type { WazuhApiResponse, WazuhAuthResponseData } from './types/common';

interface CachedToken {
  token: string;
  expiresAt: number; // Unix timestamp in ms
}

let tokenCache: CachedToken | null = null;
let activeAuthPromise: Promise<string> | null = null;

// Reusable custom dispatcher for Wazuh HTTPS requests (isolated self-signed cert handling)
let cachedDispatcher: Agent | null = null;

export function getWazuhDispatcher(): Agent | undefined {
  const config = getWazuhConfig();
  if (!config.allowSelfSignedCert) {
    return undefined; // Use system standard root CAs in production
  }

  if (!cachedDispatcher) {
    cachedDispatcher = new Agent({
      connect: {
        rejectUnauthorized: false,
      },
      pipelining: 0,
      keepAliveTimeout: 10000,
      keepAliveMaxTimeout: 15000,
    });
  }

  return cachedDispatcher;
}

/**
 * Parses JWT expiration safely without external libraries.
 */
function extractJwtExpiry(jwt: string): number | null {
  try {
    const parts = jwt.split('.');
    if (parts.length < 2) return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000;
    }
  } catch {
    // If decoding fails, fall back to default window
  }
  return null;
}

/**
 * Invalidates the cached token, forcing re-authentication on the next request.
 */
export function invalidateWazuhToken(): void {
  tokenCache = null;
}

/**
 * Fetches a new token from Wazuh Manager API.
 */
async function authenticate(): Promise<string> {
  const config = getWazuhConfig();
  const authUrl = `${config.apiUrl}${WAZUH_ENDPOINTS.AUTH}`;
  const credentials = Buffer.from(`${config.username}:${config.password}`).toString('base64');
  const dispatcher = getWazuhDispatcher();

  console.log(`[WazuhAuth] → Authenticating with Wazuh Manager at ${authUrl} (user: ${config.username})`);
  console.log(`[WazuhAuth DEBUG] rawUrl: "${config.apiUrl}", authUrl: "${authUrl}", typeof: ${typeof authUrl}`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(authUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      // Pass isolated dispatcher for self-signed certificates
      // @ts-expect-error Node.js undici dispatcher option
      dispatcher,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.status === 401 || response.status === 403) {
      console.error(`[WazuhAuth] ✗ Authentication rejected by Wazuh: HTTP ${response.status}`);
      throw new WazuhAuthError(
        'Authentication failed: Invalid Wazuh username or password.',
        response.status
      );
    }

    if (!response.ok) {
      console.error(`[WazuhAuth] ✗ Auth endpoint HTTP ${response.status}`);
      throw new WazuhAuthError(
        `Wazuh authentication endpoint responded with status ${response.status}`,
        response.status
      );
    }

    const payload = (await response.json()) as WazuhApiResponse<WazuhAuthResponseData>;
    const token = payload?.data?.token;

    if (!token || typeof token !== 'string') {
      console.error('[WazuhAuth] ✗ No JWT token in response payload');
      throw new WazuhAuthError('Wazuh authentication succeeded but returned no valid JWT token.');
    }

    // Default expiration: 15 minutes with 60 second safety buffer
    const jwtExpiry = extractJwtExpiry(token);
    const expiresAt = jwtExpiry ? jwtExpiry - 60000 : Date.now() + 14 * 60 * 1000;

    tokenCache = { token, expiresAt };
    console.log(`[WazuhAuth] ✓ Authenticated successfully. Token cached until ${new Date(expiresAt).toLocaleTimeString()}`);
    return token;
  } catch (error) {
    clearTimeout(timeoutId);
    console.error('[WazuhAuth] ✗ Authentication error:', error instanceof Error ? error.message : error);

    if (error instanceof WazuhAuthError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new WazuhConnectionError(`Timed out after ${config.timeoutMs}ms while authenticating with Wazuh.`);
    }

    throw new WazuhConnectionError(
      `Failed to connect to Wazuh Manager authentication endpoint (${authUrl})`,
      error
    );
  }
}

/**
 * Retrieves a valid authentication token, reusing cached token if still valid.
 * Uses mutex / promise deduplication to prevent concurrent authentication stampedes.
 */
export async function getWazuhToken(): Promise<string> {
  const now = Date.now();

  if (tokenCache && tokenCache.expiresAt > now) {
    return tokenCache.token;
  }

  // Deduplicate concurrent auth requests
  if (!activeAuthPromise) {
    activeAuthPromise = authenticate().finally(() => {
      activeAuthPromise = null;
    });
  }

  return activeAuthPromise;
}
