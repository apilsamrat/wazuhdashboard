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

    console.log(`[API /api/wazuh/agents/${id}/detections] → Fetching device detections`);

    const agent = await agentsService.getAgentById(id);
    const agentName = agent?.name;

    const detections = await logsService.getAgentDeviceDetections(id, agentName);

    console.log(`[API /api/wazuh/agents/${id}/detections] ✓ Returned ${detections.rootcheck.total} rootchecks, ${detections.syscheck.total} syschecks, ${detections.sca.total} sca checks`);

    return NextResponse.json({
      success: true,
      data: detections,
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]/detections] ✗ GET error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
