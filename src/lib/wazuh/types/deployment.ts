/**
 * Typed interfaces for platform deployment and agent installation instructions.
 */

export type PlatformId = 'macos' | 'linux' | 'windows';
export type MacArchitecture = 'arm64' | 'intel64';
export type LinuxPackageType = 'deb' | 'rpm';

export interface DeploymentStep {
  step: number;
  title: string;
  command: string;
  description?: string;
}

export interface PlatformInstructions {
  id: string;
  name: string;
  badge?: string;
  packageUrl: string;
  packageName: string;
  steps: DeploymentStep[];
  oneLinerCommand: string;
  docUrl: string;
  docTitle: string;
}

export interface AgentDeploymentPlan {
  agent: {
    id: string;
    name: string;
    ip: string;
    group?: string;
    key: string;
  };
  manager: {
    address: string;
    version: string;
  };
  instructions: {
    macos: {
      arm64: PlatformInstructions;
      intel64: PlatformInstructions;
    };
    linux: {
      deb: PlatformInstructions;
      rpm: PlatformInstructions;
    };
    windows: PlatformInstructions;
  };
}
