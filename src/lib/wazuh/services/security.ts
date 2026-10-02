import { getWazuhConfig, updateWazuhPassword } from '@/lib/config/env';
import { getWazuhDispatcher, invalidateWazuhToken, getWazuhToken } from '../auth';
import { wazuhClient } from '../client';
import { WAZUH_ENDPOINTS } from '../endpoints';
import { WazuhApiError, WazuhAuthError } from '../errors';
import type { WazuhListResponse } from '../types/common';

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResult {
  username: string;
  message: string;
}

export class SecurityService {
  /**
   * Validates that a password satisfies Wazuh's strict complexity policy:
   * - 8 to 64 characters
   * - At least 1 uppercase letter
   * - At least 1 lowercase letter
   * - At least 1 number
   * - At least 1 special character / symbol
   */
  public validatePassword(password: string): { valid: boolean; error?: string } {
    if (!password || password.length < 8) {
      return { valid: false, error: 'Password must be at least 8 characters long.' };
    }
    if (password.length > 64) {
      return { valid: false, error: 'Password cannot exceed 64 characters.' };
    }
    if (!/[A-Z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one uppercase letter (A-Z).' };
    }
    if (!/[a-z]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one lowercase letter (a-z).' };
    }
    if (!/[0-9]/.test(password)) {
      return { valid: false, error: 'Password must contain at least one number (0-9).' };
    }
    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
      return {
        valid: false,
        error: 'Password must contain at least one special character (!@#$%^&*...).',
      };
    }
    return { valid: true };
  }

  /**
   * Updates the password for the configured Wazuh Manager API user.
   *
   * Flow:
   * 1. Verifies the user's current password via direct authentication.
   * 2. Validates new password complexity against Wazuh policy.
   * 3. Discovers user ID from GET /security/users.
   * 4. Updates password via PUT /security/users/{id}.
   * 5. Persists the updated password into runtime config and .env.local.
   * 6. Invalidates stale token cache and establishes fresh session.
   */
  public async changeManagerPassword(payload: ChangePasswordPayload): Promise<ChangePasswordResult> {
    const config = getWazuhConfig();
    const username = config.username;

    const { currentPassword, newPassword } = payload;

    if (!currentPassword) {
      throw new WazuhApiError('Current password is required.', 400);
    }
    if (!newPassword) {
      throw new WazuhApiError('New password is required.', 400);
    }

    if (currentPassword === newPassword) {
      throw new WazuhApiError('New password must be different from the current password.', 400);
    }

    // Step 1: Validate new password policy
    const validation = this.validatePassword(newPassword);
    if (!validation.valid) {
      throw new WazuhApiError(validation.error || 'Password does not meet complexity requirements.', 400);
    }

    console.log(`[SecurityService] → Verifying current credentials for manager user "${username}"...`);

    // Step 2: Verify current password against Wazuh Manager authenticate endpoint
    const dispatcher = getWazuhDispatcher();
    const authUrl = `${config.apiUrl}${WAZUH_ENDPOINTS.AUTH}`;
    const credentials = Buffer.from(`${username}:${currentPassword}`).toString('base64');

    const authCheckRes = await fetch(authUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
      // @ts-expect-error dispatcher option in node fetch
      dispatcher,
    });

    if (!authCheckRes.ok) {
      console.warn(`[SecurityService] ⚠ Current password verification failed for "${username}" (HTTP ${authCheckRes.status})`);
      throw new WazuhAuthError('Current password is incorrect. Please verify and try again.', 401);
    }

    console.log(`[SecurityService] ✓ Current password verified for "${username}". Locating user record...`);

    // Step 3: Find user ID on Wazuh Manager
    let userId: number | string = 1;
    try {
      const usersList = await wazuhClient.get<WazuhListResponse<{ id: number; username: string }>>(
        WAZUH_ENDPOINTS.SECURITY_USERS
      );
      const matchedUser = usersList.affected_items?.find((u) => u.username === username);
      if (matchedUser) {
        userId = matchedUser.id;
      }
    } catch (err) {
      console.warn('[SecurityService] ⚠ Could not query /security/users list, defaulting to ID 1:', err);
    }

    console.log(`[SecurityService] → Updating password for user "${username}" (ID: ${userId})...`);

    // Step 4: Call PUT /security/users/{user_id} with new password
    await wazuhClient.put(
      WAZUH_ENDPOINTS.SECURITY_USER_BY_ID(userId),
      { password: newPassword }
    );

    console.log(`[SecurityService] ✓ Password updated on Wazuh Manager. Synchronizing local config...`);

    // Step 5: Update runtime environment and persist to .env.local
    await updateWazuhPassword(newPassword);

    // Step 6: Invalidate cached token so subsequent requests re-negotiate with the new password
    invalidateWazuhToken();

    // Step 7: Perform immediate validation re-authentication
    try {
      await getWazuhToken();
      console.log(`[SecurityService] ✓ Successfully re-authenticated with the new password.`);
    } catch (reAuthErr) {
      console.error(`[SecurityService] ✗ Re-authentication with updated password failed:`, reAuthErr);
    }

    return {
      username,
      message: `Password for manager user "${username}" was changed successfully. Local credentials have been synchronized.`,
    };
  }
}

export const securityService = new SecurityService();
