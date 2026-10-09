/**
 * Typed error classes and error response sanitizers for Wazuh operations.
 */

export class WazuhError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(message: string, code = 'WAZUH_ERROR', statusCode = 500) {
    super(message);
    this.name = 'WazuhError';
    this.code = code;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class WazuhConfigError extends WazuhError {
  constructor(message: string) {
    super(message, 'WAZUH_CONFIG_ERROR', 500);
    this.name = 'WazuhConfigError';
  }
}

export class WazuhAuthError extends WazuhError {
  constructor(message: string, statusCode = 401) {
    super(message, 'WAZUH_AUTH_ERROR', statusCode);
    this.name = 'WazuhAuthError';
  }
}

export class WazuhConnectionError extends WazuhError {
  constructor(message: string, originalError?: unknown) {
    super(message, 'WAZUH_CONNECTION_ERROR', 503);
    this.name = 'WazuhConnectionError';
    if (originalError && typeof originalError === 'object' && 'stack' in originalError) {
      // Keep internal reference for debugging, never serialized to client
      this.cause = originalError;
    }
  }
}

export class WazuhApiError extends WazuhError {
  readonly wazuhErrorCode?: number;
  readonly remediation?: string;

  constructor(message: string, statusCode = 500, wazuhErrorCode?: number, remediation?: string) {
    super(message, 'WAZUH_API_ERROR', statusCode);
    this.name = 'WazuhApiError';
    this.wazuhErrorCode = wazuhErrorCode;
    this.remediation = remediation;
  }
}


export interface SafeErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    status: number;
  };
}

/**
 * Converts any caught error into a safe client response that never leaks
 * credentials, tokens, or server filesystem paths.
 */
export function formatSafeError(error: unknown): { response: SafeErrorResponse; status: number } {
  if (error instanceof WazuhAuthError) {
    return {
      response: {
        success: false,
        error: {
          message: 'Failed to authenticate with Wazuh Manager. Please check your credentials.',
          code: error.code,
          status: error.statusCode,
        },
      },
      status: error.statusCode,
    };
  }

  if (error instanceof WazuhConnectionError) {
    let causeDetail = '';
    if (error.cause instanceof Error) {
      causeDetail = error.cause.message;
      const innerCause = (error.cause as unknown as { cause?: Error | { message?: string; code?: string } }).cause;
      if (innerCause) {
        const innerMsg = typeof innerCause === 'object' && 'message' in innerCause ? innerCause.message : String(innerCause);
        const innerCode = typeof innerCause === 'object' && 'code' in innerCause ? ` [${innerCause.code}]` : '';
        causeDetail += ` (${innerMsg}${innerCode})`;
      }
    }
    const causeMsg = causeDetail ? `: ${causeDetail}` : '';
    return {
      response: {
        success: false,
        error: {
          message: `${error.message}${causeMsg}`,
          code: error.code,
          status: error.statusCode,
        },
      },
      status: error.statusCode,
    };
  }

  if (error instanceof WazuhConfigError) {
    return {
      response: {
        success: false,
        error: {
          message: error.message || 'Wazuh server configuration is missing. Please configure .env.local with your credentials.',
          code: error.code,
          status: error.statusCode,
        },
      },
      status: error.statusCode,
    };
  }

  if (error instanceof WazuhApiError) {
    const fullMsg = error.remediation
      ? `${error.message}. Remediation: ${error.remediation}`
      : error.message;

    return {
      response: {
        success: false,
        error: {
          message: fullMsg || 'Wazuh API responded with an error.',
          code: error.code,
          status: error.statusCode,
        },
      },
      status: error.statusCode,
    };
  }

  // Generic fallback: never expose raw message or stack
  return {
    response: {
      success: false,
      error: {
        message: 'An unexpected internal error occurred while processing the Wazuh request.',
        code: 'INTERNAL_SERVER_ERROR',
        status: 500,
      },
    },
    status: 500,
  };
}
