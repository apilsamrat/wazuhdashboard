import type { WazuhAgentStatus } from './common';

export interface WazuhAgentOS {
  name?: string;
  version?: string;
  platform?: string;
  uname?: string;
  arch?: string;
  major?: string;
  minor?: string;
  build?: string;
  codename?: string;
}

export interface WazuhAgent {
  id: string;
  name: string;
  ip?: string;
  os?: WazuhAgentOS;
  version?: string;
  status: WazuhAgentStatus;
  lastKeepAlive?: string;
  group_config_status?: string;
  manager?: string;
  node_name?: string;
  dateAdd?: string;
  registerIP?: string;
  status_code?: number;
  group?: string[];
  configSum?: string;
  mergedSum?: string;
}

export interface WazuhAgentsQueryResult {
  agents: WazuhAgent[];
  total: number;
}

export interface WazuhAgentQueryParams {
  offset?: number;
  limit?: number;
  search?: string;
  status?: string;
  sort?: string;
  agents_list?: string;
}

export interface CreateAgentPayload {
  name: string;
  ip?: string;
  force?: {
    enabled: boolean;
  };
}

export interface CreateAgentResult {
  id: string;
  key: string;
}

import type { AgentDeploymentPlan } from './deployment';

export interface AgentDetails extends WazuhAgent {
  key?: string;
  deployment?: AgentDeploymentPlan;
}

