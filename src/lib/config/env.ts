/**
 * Centralized, typed configuration module for Wazuh integration.
 * This is the SINGLE SOURCE OF TRUTH for all Wazuh configuration.
 *
 * This file is strictly for server-side use and must NEVER be imported in client components.
 */

import { WazuhConfigError } from '../wazuh/errors';

export interface WazuhConfig {
  apiUrl: string;
  username: string;
  password: string;
  timeoutMs: number;
  allowSelfSignedCert: boolean;
  wazuhVersion: string;
  managerAddress: string;
}

function getEnvVar(key: string, required = true, defaultValue = ''): string {
  const value = process.env[key] ?? defaultValue;
  if (required && !value) {
    throw new WazuhConfigError(
      `Missing required environment variable "${key}". Please configure it in your .env.local file.`
    );
  }
  return value;
}

let cachedConfig: WazuhConfig | null = null;

export function getWazuhConfig(): WazuhConfig {
  if (typeof window !== 'undefined') {
    throw new Error(
      '[Wazuh Security Violation]: Wazuh configuration is server-only and cannot be accessed on the client.'
    );
  }

  if (cachedConfig) {
    return cachedConfig;
  }

  const rawUrl = getEnvVar('WAZUH_API_URL', true, 'https://10.233.105.73:55000').trim();
  // Strip trailing slashes to guarantee clean endpoint concatenation
  const apiUrl = rawUrl.replace(/\/+$/, '');

  const username = getEnvVar('WAZUH_API_USERNAME', true);
  const password = getEnvVar('WAZUH_API_PASSWORD', true);

  const timeoutMsStr = getEnvVar('WAZUH_TIMEOUT_MS', false, '10000');
  const timeoutMs = parseInt(timeoutMsStr, 10) || 10000;

  const allowSelfSignedRaw = getEnvVar('WAZUH_ALLOW_SELF_SIGNED_CERT', false, '');
  const allowSelfSignedCert =
    allowSelfSignedRaw !== ''
      ? allowSelfSignedRaw.toLowerCase() === 'true'
      : process.env.NODE_ENV !== 'production';

  const wazuhVersion = getEnvVar('WAZUH_VERSION', false, '4.14.8').trim();

  // Extract hostname from apiUrl if WAZUH_MANAGER_ADDRESS is not explicitly set
  let extractedHost = '127.0.0.1';
  try {
    const parsed = new URL(apiUrl);
    extractedHost = parsed.hostname;
  } catch {
    // fallback
  }
  const managerAddress = getEnvVar('WAZUH_MANAGER_ADDRESS', false, extractedHost).trim();

  cachedConfig = {
    apiUrl,
    username,
    password,
    timeoutMs,
    allowSelfSignedCert,
    wazuhVersion,
    managerAddress,
  };

  return cachedConfig;
}

/**
 * Updates the stored manager password both in active runtime memory and writes
 * it persistently to .env.local without destroying other settings.
 */
export async function updateWazuhPassword(newPassword: string): Promise<void> {
  const currentConfig = getWazuhConfig();
  currentConfig.password = newPassword;
  process.env.WAZUH_API_PASSWORD = newPassword;

  try {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const envPath = path.resolve(process.cwd(), '.env.local');

    try {
      const content = await fs.readFile(envPath, 'utf8');
      const regex = /^WAZUH_API_PASSWORD=.*$/m;
      let updated: string;
      if (regex.test(content)) {
        updated = content.replace(regex, `WAZUH_API_PASSWORD=${newPassword}`);
      } else {
        updated = `${content}\nWAZUH_API_PASSWORD=${newPassword}\n`;
      }
      await fs.writeFile(envPath, updated, 'utf8');
      console.log('[WazuhConfig] ✓ Successfully persisted updated password to .env.local');
    } catch {
      // In non-filesystem or read-only environments, process.env is still updated in memory
    }
  } catch (err) {
    console.warn('[WazuhConfig] ⚠ Could not persist password to .env.local:', err);
  }
}

