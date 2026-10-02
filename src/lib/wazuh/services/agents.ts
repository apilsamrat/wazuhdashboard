import { wazuhClient } from '../client';
import { WAZUH_ENDPOINTS } from '../endpoints';
import { WazuhApiError } from '../errors';
import type {
  AgentDetails,
  CreateAgentPayload,
  CreateAgentResult,
  WazuhAgent,
  WazuhAgentQueryParams,
  WazuhAgentsQueryResult,
} from '../types/agents';
import type { WazuhListResponse } from '../types/common';

export class AgentsService {
  /**
   * Retrieves the list of agents registered with the Wazuh Manager.
   * Calls GET /agents via the centralized WazuhClient.
   */
  public async getAgents(params?: WazuhAgentQueryParams): Promise<WazuhAgentsQueryResult> {
    const queryParams: Record<string, string | number | undefined> = {};

    if (params?.offset !== undefined) queryParams.offset = params.offset;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.search) queryParams.search = params.search;
    if (params?.status) queryParams.status = params.status;
    if (params?.sort) queryParams.sort = params.sort;
    if (params?.agents_list) queryParams.agents_list = params.agents_list;

    const result = await wazuhClient.get<WazuhListResponse<WazuhAgent>>(
      WAZUH_ENDPOINTS.AGENTS,
      queryParams
    );

    return {
      agents: result.affected_items || [],
      total: result.total_affected_items ?? (result.affected_items ? result.affected_items.length : 0),
    };
  }

  /**
   * Retrieves single agent details by ID.
   * In Wazuh 4.x, queries GET /agents?agents_list=<id> and enriches with key if available.
   */
  public async getAgentById(id: string): Promise<AgentDetails | null> {
    const result = await wazuhClient.get<WazuhListResponse<WazuhAgent>>(
      WAZUH_ENDPOINTS.AGENTS,
      { agents_list: id }
    );

    if (!result.affected_items || result.affected_items.length === 0) {
      return null;
    }

    const agent = result.affected_items[0];
    let key: string | undefined = undefined;

    // Agent 000 is the Wazuh Manager and has no enrollment key
    if (id !== '000') {
      try {
        key = (await this.getAgentKey(id)) || undefined;
      } catch {
        // Non-fatal if key retrieval fails
      }
    }

    return {
      ...agent,
      key,
    };
  }

  /**
   * Retrieves enrollment key for an agent.
   */
  public async getAgentKey(id: string): Promise<string | null> {
    try {
      const response = await wazuhClient.get<WazuhListResponse<{ id: string; key: string }>>(
        WAZUH_ENDPOINTS.AGENT_KEY(id)
      );
      if (response.affected_items && response.affected_items.length > 0) {
        return response.affected_items[0].key;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Enrolls / creates a new agent on Wazuh Manager.
   * Calls POST /agents.
   */
  public async createAgent(payload: CreateAgentPayload): Promise<CreateAgentResult> {
    const body: Record<string, unknown> = {
      name: payload.name.trim(),
      ip: payload.ip && payload.ip.trim() ? payload.ip.trim() : 'any',
    };

    if (payload.force) {
      body.force = payload.force;
    }

    const result = await wazuhClient.post<CreateAgentResult>(
      WAZUH_ENDPOINTS.AGENTS,
      body
    );

    return result;
  }

  /**
   * Deletes an agent from Wazuh Manager.
   * Calls DELETE /agents?agents_list=<id>&status=all&purge=true.
   */
  public async deleteAgent(
    id: string,
    options?: { status?: string; purge?: boolean; olderThan?: string }
  ): Promise<{ id: string; message: string }> {
    const params: Record<string, string | boolean> = {
      agents_list: id,
      status: options?.status || 'all',
      purge: options?.purge !== false,
      older_than: options?.olderThan || '0s',
    };

    const result = await wazuhClient.delete<WazuhListResponse<string>>(
      WAZUH_ENDPOINTS.AGENTS,
      { params }
    );

    if (result.total_failed_items && result.total_failed_items > 0) {
      const failed = result.failed_items?.[0]?.error?.message || 'Agent could not be deleted.';
      throw new WazuhApiError(failed, 400);
    }

    if (!result.affected_items || result.affected_items.length === 0) {
      const failed = result.failed_items?.[0]?.error?.message || 'No agents were deleted.';
      throw new WazuhApiError(failed, 400);
    }

    return {
      id,
      message: `Agent ${id} deleted successfully.`,
    };
  }

  /**
   * Triggers an agent restart via PUT /agents/:id/restart.
   */
  public async restartAgent(id: string): Promise<{ id: string; message: string }> {
    const result = await wazuhClient.put<WazuhListResponse<string>>(
      WAZUH_ENDPOINTS.AGENT_RESTART(id)
    );

    if (result.total_failed_items && result.total_failed_items > 0) {
      const failed = result.failed_items?.[0]?.error?.message || 'Agent could not be restarted.';
      throw new WazuhApiError(failed, 400);
    }

    return {
      id,
      message: `Restart command sent to agent ${id}.`,
    };
  }

  /**
   * Triggers a Syscheck / FIM scan via PUT /syscheck?agents_list=:id.
   */
  public async triggerSyscheck(id: string): Promise<{ id: string; message: string }> {
    const result = await wazuhClient.put<WazuhListResponse<string>>(
      `${WAZUH_ENDPOINTS.SYSCHECK}?agents_list=${encodeURIComponent(id)}`
    );

    if (result.total_failed_items && result.total_failed_items > 0) {
      const failed = result.failed_items?.[0]?.error?.message || 'Syscheck scan could not be triggered.';
      throw new WazuhApiError(failed, 400);
    }

    return {
      id,
      message: `Syscheck integrity scan dispatched to agent ${id}.`,
    };
  }
}

export const agentsService = new AgentsService();
