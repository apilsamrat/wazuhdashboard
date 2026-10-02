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

    console.log(`[API /api/wazuh/agents/${id}/scan] → Dispatching Syscheck integrity scan`);
    const result = await agentsService.triggerSyscheck(id);
    console.log(`[API /api/wazuh/agents/${id}/scan] ✓ Syscheck scan dispatched`);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[API /api/wazuh/agents/[id]/scan] ✗ Error:', error instanceof Error ? error.message : error);
    const { response, status } = formatSafeError(error);
    return NextResponse.json(response, { status });
  }
}
