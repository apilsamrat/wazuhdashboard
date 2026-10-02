import { NextRequest, NextResponse } from 'next/server';
import { securityService } from '@/lib/wazuh/services/security';
import { formatSafeError, WazuhApiError } from '@/lib/wazuh/errors';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      throw new WazuhApiError('Invalid request body. Expected JSON object.', 400);
    }

    const { currentPassword, newPassword, confirmPassword } = body;

    if (!currentPassword) {
      throw new WazuhApiError('Current password is required.', 400);
    }

    if (!newPassword) {
      throw new WazuhApiError('New password is required.', 400);
    }

    if (newPassword !== confirmPassword) {
      throw new WazuhApiError('New password and confirmation password do not match.', 400);
    }

    console.log('[API /api/wazuh/manager/password] → Request to change manager password');

    const result = await securityService.changeManagerPassword({
      currentPassword,
      newPassword,
    });

    console.log('[API /api/wazuh/manager/password] ✓ Password changed successfully for user:', result.username);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[API /api/wazuh/manager/password] ✗ Error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
