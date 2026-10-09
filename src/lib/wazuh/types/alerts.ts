export interface WazuhMitreAttack {
  id: string[];
  tactic: string[];
  technique: string[];
}

export interface WazuhSecurityAlert {
  id: string;
  timestamp: string;
  rule_id: number;
  level: number; // 1 - 16
  description: string;
  groups: string[];
  agent_id: string;
  agent_name: string;
  agent_ip: string;
  location: string;
  decoder: string;
  mitre?: WazuhMitreAttack;
  full_log?: string;
}

export interface AlertsSummary {
  critical: number; // level >= 12
  high: number;     // level 8-11
  medium: number;   // level 4-7
  low: number;      // level 1-3
  total: number;
}
