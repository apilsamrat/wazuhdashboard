import { wazuhClient } from '../client';
import { WAZUH_ENDPOINTS } from '../endpoints';
import type { WazuhListResponse } from '../types/common';
import type {
  AgentDeviceDetections,
  RootcheckFinding,
  ScaCheck,
  ScaSummary,
  SyscheckFile,
  WazuhLogEntry,
  WazuhLogsQueryParams,
  WazuhLogsQueryResult,
} from '../types/logs';

export class LogsService {
  /**
   * Retrieves log messages from the Wazuh Manager /manager/logs endpoint.
   */
  public async getManagerLogs(params?: WazuhLogsQueryParams): Promise<WazuhLogsQueryResult> {
    const queryParams: Record<string, string | number | undefined> = {};

    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.offset !== undefined) queryParams.offset = params.offset;
    if (params?.search) queryParams.search = params.search;
    if (params?.level && params.level !== 'all') queryParams.level = params.level;
    if (params?.tag) queryParams.tag = params.tag;
    if (params?.sort) queryParams.sort = params.sort;

    const result = await wazuhClient.get<WazuhListResponse<WazuhLogEntry>>(
      WAZUH_ENDPOINTS.MANAGER_LOGS,
      queryParams
    );

    return {
      logs: result.affected_items || [],
      total: result.total_affected_items ?? (result.affected_items ? result.affected_items.length : 0),
    };
  }

  /**
   * Retrieves logs relevant to a specific agent.
   * If agent is '000', retrieves manager logs.
   * Otherwise, filters manager logs by agent name or ID, or custom search query.
   */
  public async getAgentLogs(
    agentId: string,
    agentName?: string,
    params?: WazuhLogsQueryParams
  ): Promise<WazuhLogsQueryResult> {
    const searchTarget = params?.search?.trim()
      ? params.search.trim()
      : agentId === '000'
      ? undefined
      : agentName || agentId;

    return this.getManagerLogs({
      ...params,
      search: searchTarget,
    });
  }

  /**
   * Retrieves actual security anomaly & rootkit detections found on the endpoint device.
   */
  public async getAgentRootcheck(
    agentId: string,
    params?: { limit?: number; offset?: number; search?: string }
  ): Promise<{ findings: RootcheckFinding[]; total: number }> {
    try {
      const queryParams: Record<string, string | number | undefined> = {
        limit: params?.limit || 50,
      };
      if (params?.offset !== undefined) queryParams.offset = params.offset;
      if (params?.search) queryParams.search = params.search;

      const result = await wazuhClient.get<WazuhListResponse<RootcheckFinding>>(
        WAZUH_ENDPOINTS.ROOTCHECK_BY_AGENT(agentId),
        queryParams
      );

      return {
        findings: result.affected_items || [],
        total: result.total_affected_items ?? (result.affected_items ? result.affected_items.length : 0),
      };
    } catch {
      return { findings: [], total: 0 };
    }
  }

  /**
   * Retrieves actual File Integrity Monitoring (FIM / Syscheck) records detected on the device.
   */
  public async getAgentSyscheck(
    agentId: string,
    params?: { limit?: number; offset?: number; search?: string }
  ): Promise<{ files: SyscheckFile[]; total: number }> {
    try {
      const queryParams: Record<string, string | number | undefined> = {
        limit: params?.limit || 50,
      };
      if (params?.offset !== undefined) queryParams.offset = params.offset;
      if (params?.search) queryParams.search = params.search;

      const result = await wazuhClient.get<WazuhListResponse<SyscheckFile>>(
        WAZUH_ENDPOINTS.SYSCHECK_BY_AGENT(agentId),
        queryParams
      );

      return {
        files: result.affected_items || [],
        total: result.total_affected_items ?? (result.affected_items ? result.affected_items.length : 0),
      };
    } catch {
      return { files: [], total: 0 };
    }
  }

  /**
   * Retrieves Security Configuration Assessment (SCA / CIS Benchmark) detections for this agent.
   */
  public async getAgentSca(agentId: string): Promise<{ policies: ScaSummary[]; checks: ScaCheck[]; total: number }> {
    try {
      const policiesRes = await wazuhClient.get<WazuhListResponse<ScaSummary>>(
        WAZUH_ENDPOINTS.SCA_BY_AGENT(agentId)
      );

      const policies = policiesRes.affected_items || [];
      let checks: ScaCheck[] = [];

      if (policies.length > 0 && policies[0].policy_id) {
        const checksRes = await wazuhClient.get<WazuhListResponse<ScaCheck>>(
          WAZUH_ENDPOINTS.SCA_CHECKS_BY_AGENT(agentId, policies[0].policy_id),
          { limit: 100 }
        );
        checks = checksRes.affected_items || [];
      }

      return {
        policies,
        checks,
        total: checks.length,
      };
    } catch {
      return { policies: [], checks: [], total: 0 };
    }
  }

  /**
   * Aggregates all live security detections on the endpoint.
   */
  public async getAgentDeviceDetections(agentId: string, agentName?: string): Promise<AgentDeviceDetections> {
    const [rootcheck, syscheck, sca] = await Promise.all([
      this.getAgentRootcheck(agentId),
      this.getAgentSyscheck(agentId, { limit: 50 }),
      this.getAgentSca(agentId),
    ]);

    return {
      agentId,
      agentName,
      rootcheck,
      syscheck,
      sca,
    };
  }
}

export const logsService = new LogsService();
