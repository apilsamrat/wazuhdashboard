import { NextRequest, NextResponse } from 'next/server';
import { agentsService } from '@/lib/wazuh/services/agents';
import { formatSafeError, WazuhApiError } from '@/lib/wazuh/errors';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    if (!id) {
      throw new WazuhApiError('Agent ID is required.', 400);
    }

    console.log(`[API /api/wazuh/agents/${id}/restart] → Sending restart command`);
    const result = await agentsService.restartAgent(id);
    console.log(`[API /api/wazuh/agents/${id}/restart] ✓ Restart command sent`);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]/restart] ✗ Error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
