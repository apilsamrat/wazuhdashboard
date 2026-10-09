export interface ComplianceRequirement {
  id: string; // e.g. "Req 10.2.1" or "NIST AU-2"
  title: string;
  description: string;
  framework: 'PCI_DSS' | 'HIPAA' | 'NIST_800_53' | 'GDPR' | 'TSC';
  status: 'passed' | 'warning' | 'failed';
  alerts_count: number;
}

export interface ComplianceFrameworkSummary {
  framework: string;
  display_name: string;
  score: number;
  total_controls: number;
  passed_controls: number;
  failed_controls: number;
  warning_controls: number;
}
