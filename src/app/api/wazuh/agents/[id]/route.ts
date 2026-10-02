import { NextRequest, NextResponse } from 'next/server';
import { agentsService } from '@/lib/wazuh/services/agents';
import { deploymentService } from '@/lib/wazuh/services/deployment';
import { formatSafeError, WazuhApiError } from '@/lib/wazuh/errors';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      throw new WazuhApiError('Agent ID is required.', 400);
    }

    console.log(`[API /api/wazuh/agents/${id}] → GET agent details`);
    const agent = await agentsService.getAgentById(id);
    if (!agent) {
      console.warn(`[API /api/wazuh/agents/${id}] ⚠ Agent not found`);
      return NextResponse.json(
        {
          success: false,
          error: {
            message: `Agent with ID '${id}' not found.`,
            code: 'NOT_FOUND',
            status: 404,
          },
        },
        { status: 404 }
      );
    }

    let deployment = undefined;
    if (id !== '000') {
      try {
        deployment = deploymentService.generateDeploymentPlan({
          agentId: agent.id,
          agentName: agent.name,
          ip: agent.registerIP || agent.ip || 'any',
          group: agent.group?.[0],
          key: agent.key || '',
        });
      } catch (depErr) {
        console.warn(`[API /api/wazuh/agents/${id}] ⚠ Could not generate deployment plan:`, depErr);
      }
    }

    console.log(`[API /api/wazuh/agents/${id}] ✓ GET success: "${agent.name}" (${agent.status})`);
    return NextResponse.json({
      success: true,
      data: {
        ...agent,
        deployment,
      },
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]] ✗ GET error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      throw new WazuhApiError('Agent ID is required.', 400);
    }

    if (id === '000') {
      console.warn('[API /api/wazuh/agents/000] ⚠ Attempted to delete agent 000 (Manager)');
      throw new WazuhApiError('Agent 000 (Wazuh Manager) cannot be deleted.', 400);
    }

    const searchParams = request.nextUrl.searchParams;
    const purge = searchParams.get('purge') !== 'false';
    const statusFilter = searchParams.get('status') || 'all';
    const olderThan = searchParams.get('older_than') || '0s';

    console.log(`[API /api/wazuh/agents/${id}] → DELETE agent (purge=${purge}, status=${statusFilter}, olderThan=${olderThan})`);
    const result = await agentsService.deleteAgent(id, {
      purge,
      status: statusFilter,
      olderThan,
    });

    console.log(`[API /api/wazuh/agents/${id}] ✓ DELETE success:`, result.message);
    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]] ✗ DELETE error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
