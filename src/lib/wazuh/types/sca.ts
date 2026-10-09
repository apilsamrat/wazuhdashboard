export interface ScaPolicySummary {
  policy_id: string;
  name: string;
  description: string;
  pass_count: number;
  fail_count: number;
  score: number; // 0 - 100 percentage
  total_checks: number;
}

export interface ScaCheckResult {
  id: number;
  policy_id: string;
  title: string;
  status: 'passed' | 'failed';
  rationale: string;
  remediation: string;
  compliance?: {
    cis?: string;
    cis_csc?: string;
  };
  file_checked?: string;
}
