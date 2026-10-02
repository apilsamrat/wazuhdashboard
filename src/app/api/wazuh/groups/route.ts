import { NextRequest, NextResponse } from 'next/server';
import { groupsService } from '@/lib/wazuh/services/groups';
import { formatSafeError, WazuhApiError } from '@/lib/wazuh/errors';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    console.log('[API /api/wazuh/groups] → GET groups list');
    const groups = await groupsService.getGroups();
    console.log(`[API /api/wazuh/groups] ✓ GET success: retrieved ${groups.length} groups`);

    return NextResponse.json({
      success: true,
      data: {
        groups,
        total: groups.length,
      },
    });
  } catch (error) {
    console.error('[API /api/wazuh/groups] ✗ GET error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    const groupId = body?.group_id || body?.name;
    if (!groupId || typeof groupId !== 'string' || !groupId.trim()) {
      throw new WazuhApiError('group_id is required.', 400);
    }

    const cleanGroupId = groupId.trim();
    if (/\s/.test(cleanGroupId)) {
      throw new WazuhApiError('Group ID cannot contain spaces. Use dashes or underscores.', 400);
    }

    console.log(`[API /api/wazuh/groups] → POST create group "${cleanGroupId}"`);
    const result = await groupsService.createGroup(cleanGroupId);
    console.log(`[API /api/wazuh/groups] ✓ POST success: group "${cleanGroupId}" created`);

    return NextResponse.json(
      {
        success: true,
        data: result,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API /api/wazuh/groups] ✗ POST error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
