/**
 * Common Wazuh API response envelope and utility types.
 */

export interface WazuhApiResponse<T> {
  data: T;
  message?: string;
  title?: string;
  detail?: string;
  remediation?: string;
  error: number;
}

export interface WazuhListResponse<T> {
  affected_items: T[];
  total_affected_items: number;
  total_failed_items?: number;
  failed_items?: Array<{
    id?: string[];
    error?: {
      code?: number;
      message?: string;
    };
  }>;
}

export interface WazuhAuthResponseData {
  token: string;
}

export type WazuhAgentStatus = 'active' | 'disconnected' | 'pending' | 'never_connected' | string;
