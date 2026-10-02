import { NextRequest, NextResponse } from 'next/server';
import { groupsService } from '@/lib/wazuh/services/groups';
import { formatSafeError, WazuhApiError } from '@/lib/wazuh/errors';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ id: string; group: string }>;
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id, group } = await params;

    if (!id || !group) {
      throw new WazuhApiError('Both agent ID and group ID are required.', 400);
    }

    if (id === '000') {
      console.warn('[API /agents/000/group] ⚠ Cannot assign manager 000 to group');
      throw new WazuhApiError('Agent 000 (Wazuh Manager) cannot be assigned to groups.', 400);
    }

    console.log(`[API /api/wazuh/agents/${id}/group/${group}] → PUT assign agent to group`);
    const result = await groupsService.assignAgentToGroup(id, group);
    console.log(`[API /api/wazuh/agents/${id}/group/${group}] ✓ PUT success:`, result.message);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]/group/[group]] ✗ PUT error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id, group } = await params;

    if (!id || !group) {
      throw new WazuhApiError('Both agent ID and group ID are required.', 400);
    }

    console.log(`[API /api/wazuh/agents/${id}/group/${group}] → DELETE remove agent from group`);
    const result = await groupsService.removeAgentFromGroup(id, group);
    console.log(`[API /api/wazuh/agents/${id}/group/${group}] ✓ DELETE success:`, result.message);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]/group/[group]] ✗ DELETE error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
