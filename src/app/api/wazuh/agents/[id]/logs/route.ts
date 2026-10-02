import { NextRequest, NextResponse } from 'next/server';
import { agentsService } from '@/lib/wazuh/services/agents';
import { logsService } from '@/lib/wazuh/services/logs';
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

    const searchParams = request.nextUrl.searchParams;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 100;
    const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!, 10) : 0;
    const search = searchParams.get('search') || undefined;
    const level = searchParams.get('level') || undefined;
    const tag = searchParams.get('tag') || undefined;
    const scope = searchParams.get('scope') || 'agent'; // 'agent' | 'all'

    console.log(`[API /api/wazuh/agents/${id}/logs] → GET logs (scope=${scope}, search=${search || 'none'}, level=${level || 'all'})`);

    let agentName: string | undefined = undefined;
    if (id !== '000' && scope !== 'all') {
      const agent = await agentsService.getAgentById(id);
      if (agent) {
        agentName = agent.name;
      }
    }

    let result;
    if (scope === 'all' || id === '000') {
      result = await logsService.getManagerLogs({
        limit,
        offset,
        search,
        level,
        tag,
      });
    } else {
      result = await logsService.getAgentLogs(id, agentName, {
        limit,
        offset,
        search,
        level,
        tag,
      });
    }

    console.log(`[API /api/wazuh/agents/${id}/logs] ✓ Returned ${result.logs.length} logs (total: ${result.total})`);

    return NextResponse.json({
      success: true,
      data: {
        agentId: id,
        agentName,
        logs: result.logs,
        total: result.total,
      },
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]/logs] ✗ GET error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
