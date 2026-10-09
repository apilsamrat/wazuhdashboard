export type VulnerabilitySeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Untriaged';

export interface WazuhVulnerability {
  id: string;
  cve: string;
  title: string;
  severity: VulnerabilitySeverity;
  cvss3_score: number;
  agent_id: string;
  agent_name: string;
  package_name: string;
  package_version: string;
  architecture: string;
  status: 'AFFECTED' | 'PENDING' | 'FIXED';
  published: string;
  detected_at: string;
  remediation?: string;
  references?: string[];
}

export interface VulnerabilitySummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
}
