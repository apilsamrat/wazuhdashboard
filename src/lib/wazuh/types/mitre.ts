export interface MitreTechnique {
  id: string; // e.g. T1110.001
  name: string; // e.g. Password Guessing
  tactic: string; // e.g. Credential Access
  alertCount: number;
  description: string;
  subtechniques?: string[];
}

export interface MitreTacticGroup {
  id: string;
  name: string; // e.g. "Initial Access", "Execution"
  techniques: MitreTechnique[];
  totalAlerts: number;
}
