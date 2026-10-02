import { NextRequest, NextResponse } from 'next/server';
import { agentsService } from '@/lib/wazuh/services/agents';
import { deploymentService } from '@/lib/wazuh/services/deployment';
import { formatSafeError, WazuhApiError } from '@/lib/wazuh/errors';
import type { WazuhAgentQueryParams } from '@/lib/wazuh/types/agents';

// Next.js Route Handler: Force dynamic execution since agent states change in real time
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const query: WazuhAgentQueryParams = {};

    const search = searchParams.get('search');
    if (search) query.search = search.trim();

    const status = searchParams.get('status');
    if (status && status !== 'all') query.status = status.trim();

    const limit = searchParams.get('limit');
    if (limit) {
      const parsedLimit = parseInt(limit, 10);
      if (!isNaN(parsedLimit) && parsedLimit > 0) query.limit = parsedLimit;
    }

    const offset = searchParams.get('offset');
    if (offset) {
      const parsedOffset = parseInt(offset, 10);
      if (!isNaN(parsedOffset) && parsedOffset >= 0) query.offset = parsedOffset;
    }

    console.log('[API /api/wazuh/agents] → GET request query:', query);
    const result = await agentsService.getAgents(query);
    console.log(`[API /api/wazuh/agents] ✓ GET success: retrieved ${result.agents.length} agents (total: ${result.total})`);

    return NextResponse.json({
      success: true,
      data: {
        agents: result.agents,
        total: result.total,
      },
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents] ✗ GET error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== 'object' || !body.name || typeof body.name !== 'string') {
      throw new WazuhApiError('Agent name is required.', 400);
    }

    const name = body.name.trim();
    const ip = typeof body.ip === 'string' && body.ip.trim() ? body.ip.trim() : 'any';

    // Wazuh agent name validation: spaces are forbidden by Wazuh regex
    if (/\s/.test(name)) {
      const suggestedName = name.replace(/\s+/g, '-');
      console.warn(`[API /api/wazuh/agents] ⚠ Invalid agent name with spaces: "${name}". Suggesting: "${suggestedName}"`);
      throw new WazuhApiError(
        `Agent name cannot contain spaces. Use dashes or underscores instead (e.g. "${suggestedName}").`,
        400
      );
    }

    const group = typeof body.group === 'string' && body.group.trim() ? body.group.trim() : undefined;

    console.log('[API /api/wazuh/agents] → POST request to enroll agent:', { name, ip, group });

    const result = await agentsService.createAgent({
      name,
      ip,
    });

    console.log(`[API /api/wazuh/agents] ✓ POST success: enrolled agent "${name}" with ID: ${result.id}`);

    // Generate complete platform deployment plan using centralized deployment service
    const deployment = deploymentService.generateDeploymentPlan({
      agentId: result.id,
      agentName: name,
      ip,
      group,
      key: result.key,
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          id: result.id,
          key: result.key,
          name,
          ip,
          group,
          deployment,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[API /api/wazuh/agents] ✗ POST error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
