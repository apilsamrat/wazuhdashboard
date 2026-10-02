export interface WazuhLogEntry {
  timestamp: string;
  tag: string;
  level: 'info' | 'warning' | 'error' | 'critical' | 'debug' | string;
  description: string;
}

export interface WazuhLogsQueryParams {
  search?: string;
  level?: string;
  tag?: string;
  limit?: number;
  offset?: number;
  sort?: string;
}

export interface WazuhLogsQueryResult {
  logs: WazuhLogEntry[];
  total: number;
}

export interface RootcheckFinding {
  log: string;
  date_first: string;
  date_last: string;
  status: string;
}

export interface SyscheckFile {
  file: string;
  date: string;
  mtime?: string;
  size?: number;
  perm?: string;
  uname?: string;
  gname?: string;
  sha256?: string;
  changes?: number;
}

export interface ScaSummary {
  policy_id: string;
  name: string;
  score: number;
  pass: number;
  fail: number;
  total_checks: number;
  start_scan?: string;
  end_scan?: string;
}

export interface ScaCheck {
  id: number;
  title: string;
  description: string;
  rationale?: string;
  remediation?: string;
  result: 'passed' | 'failed' | string;
  reason?: string;
  references?: string;
}

export interface AgentDeviceDetections {
  agentId: string;
  agentName?: string;
  rootcheck: {
    findings: RootcheckFinding[];
    total: number;
  };
  syscheck: {
    files: SyscheckFile[];
    total: number;
  };
  sca: {
    policies: ScaSummary[];
    checks: ScaCheck[];
    total: number;
  };
}
