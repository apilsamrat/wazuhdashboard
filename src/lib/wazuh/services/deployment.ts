import { getWazuhConfig } from '@/lib/config/env';
import type { AgentDeploymentPlan, PlatformInstructions } from '../types/deployment';

export interface DeploymentGeneratorOptions {
  agentId: string;
  agentName: string;
  ip: string;
  group?: string;
  key: string;
}

export class DeploymentService {
  /**
   * Generates a complete multi-platform deployment plan for a newly created agent.
   * Uses centralized configuration for Wazuh version and Manager IP.
   */
  public generateDeploymentPlan(options: DeploymentGeneratorOptions): AgentDeploymentPlan {
    const config = getWazuhConfig();
    const version = config.wazuhVersion || '4.14.8';
    const managerAddress = config.managerAddress;
    const { agentId, agentName, ip, group, key } = options;

    const authKey = key && key.trim() ? key.trim() : '<KEY>';
    const groupVar = group && group !== 'default' ? ` WAZUH_AGENT_GROUP='${group}'` : '';
    const winGroupVar = group && group !== 'default' ? ` WAZUH_AGENT_GROUP="${group}"` : '';

    // macOS Apple Silicon (ARM64)
    const macArmPkg = `wazuh-agent-${version}-1.arm64.pkg`;
    const macArmUrl = `https://packages.wazuh.com/4.x/macos/${macArmPkg}`;
    const macArmInstructions: PlatformInstructions = {
      id: 'macos-arm64',
      name: 'macOS Apple Silicon',
      badge: 'Apple Silicon (M1/M2/M3/M4)',
      packageUrl: macArmUrl,
      packageName: macArmPkg,
      steps: [
        {
          step: 1,
          title: 'Download Wazuh Agent package for Apple Silicon',
          command: `curl -SO ${macArmUrl}`,
          description: 'Downloads the official signed macOS ARM64 installer package.',
        },
        {
          step: 2,
          title: 'Install package with Manager configuration',
          command: `echo "WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar}" > /tmp/wazuh_envs && sudo installer -pkg ${macArmPkg} -target /`,
          description: 'Installs the agent package to /Library/Ossec and preconfigures the manager address.',
        },
        {
          step: 3,
          title: 'Import generated Agent Authentication Key',
          command: `sudo /Library/Ossec/bin/manage_agents -i "${authKey}"`,
          description: 'Imports this endpoint credentials into the agent keystore.',
        },
        {
          step: 4,
          title: 'Start the Wazuh Agent daemon',
          command: `sudo /Library/Ossec/bin/wazuh-control start`,
          description: 'Launches the agent daemon and connects to the manager.',
        },
      ],
      oneLinerCommand: `curl -SO ${macArmUrl} && echo "WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar}" > /tmp/wazuh_envs && sudo installer -pkg ${macArmPkg} -target / && sudo /Library/Ossec/bin/manage_agents -i "${authKey}" && sudo /Library/Ossec/bin/wazuh-control start`,
      docUrl: 'https://documentation.wazuh.com/current/installation-guide/wazuh-agent/wazuh-agent-package-macos.html',
      docTitle: 'Official Wazuh documentation: Install Wazuh agent on macOS',
    };

    // macOS Intel (x86_64)
    const macIntelPkg = `wazuh-agent-${version}-1.intel64.pkg`;
    const macIntelUrl = `https://packages.wazuh.com/4.x/macos/${macIntelPkg}`;
    const macIntelInstructions: PlatformInstructions = {
      id: 'macos-intel64',
      name: 'macOS Intel',
      badge: 'Intel x86_64',
      packageUrl: macIntelUrl,
      packageName: macIntelPkg,
      steps: [
        {
          step: 1,
          title: 'Download Wazuh Agent package for Intel Macs',
          command: `curl -SO ${macIntelUrl}`,
          description: 'Downloads the official signed macOS Intel installer package.',
        },
        {
          step: 2,
          title: 'Install package with Manager configuration',
          command: `echo "WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar}" > /tmp/wazuh_envs && sudo installer -pkg ${macIntelPkg} -target /`,
          description: 'Installs the agent package to /Library/Ossec and preconfigures the manager address.',
        },
        {
          step: 3,
          title: 'Import generated Agent Authentication Key',
          command: `sudo /Library/Ossec/bin/manage_agents -i "${authKey}"`,
          description: 'Imports this endpoint credentials into the agent keystore.',
        },
        {
          step: 4,
          title: 'Start the Wazuh Agent daemon',
          command: `sudo /Library/Ossec/bin/wazuh-control start`,
          description: 'Launches the agent daemon and connects to the manager.',
        },
      ],
      oneLinerCommand: `curl -SO ${macIntelUrl} && echo "WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar}" > /tmp/wazuh_envs && sudo installer -pkg ${macIntelPkg} -target / && sudo /Library/Ossec/bin/manage_agents -i "${authKey}" && sudo /Library/Ossec/bin/wazuh-control start`,
      docUrl: 'https://documentation.wazuh.com/current/installation-guide/wazuh-agent/wazuh-agent-package-macos.html',
      docTitle: 'Official Wazuh documentation: Install Wazuh agent on macOS',
    };

    // Linux Debian / Ubuntu / Kali / Mint (DEB/APT)
    const linuxDebInstructions: PlatformInstructions = {
      id: 'linux-deb',
      name: 'Debian / Ubuntu / Kali / Mint',
      badge: 'APT Package Manager',
      packageUrl: 'https://packages.wazuh.com/4.x/apt/',
      packageName: 'wazuh-agent',
      steps: [
        {
          step: 1,
          title: 'Import official Wazuh GPG key',
          command: `curl -s https://packages.wazuh.com/key/GPG-KEY-WAZUH | gpg --no-default-keyring --keyring gnupg-ring:/usr/share/keyrings/wazuh.gpg --import && chmod 644 /usr/share/keyrings/wazuh.gpg`,
          description: 'Imports the GPG key to verify Wazuh repository packages.',
        },
        {
          step: 2,
          title: 'Add Wazuh APT repository',
          command: `echo "deb [signed-by=/usr/share/keyrings/wazuh.gpg] https://packages.wazuh.com/4.x/apt/ stable main" | sudo tee /etc/apt/sources.list.d/wazuh.list && sudo apt-get update`,
          description: 'Adds the official 4.x stable repository to sources.list.',
        },
        {
          step: 3,
          title: 'Install Wazuh Agent with Manager variables',
          command: `sudo WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar} apt-get install -y wazuh-agent`,
          description: 'Installs the agent package and automatically configures ossec.conf.',
        },
        {
          step: 4,
          title: 'Import generated Agent Authentication Key',
          command: `sudo /var/ossec/bin/manage_agents -i "${authKey}"`,
          description: 'Registers this host directly using the API-generated client key.',
        },
        {
          step: 5,
          title: 'Enable and start the systemd service',
          command: `sudo systemctl daemon-reload && sudo systemctl enable wazuh-agent && sudo systemctl restart wazuh-agent`,
          description: 'Enables auto-start on boot and starts the agent service.',
        },
      ],
      oneLinerCommand: `curl -s https://packages.wazuh.com/key/GPG-KEY-WAZUH | gpg --no-default-keyring --keyring gnupg-ring:/usr/share/keyrings/wazuh.gpg --import && chmod 644 /usr/share/keyrings/wazuh.gpg && echo "deb [signed-by=/usr/share/keyrings/wazuh.gpg] https://packages.wazuh.com/4.x/apt/ stable main" | sudo tee /etc/apt/sources.list.d/wazuh.list && sudo apt-get update && sudo WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar} apt-get install -y wazuh-agent && sudo /var/ossec/bin/manage_agents -i "${authKey}" && sudo systemctl daemon-reload && sudo systemctl enable wazuh-agent && sudo systemctl restart wazuh-agent`,
      docUrl: 'https://documentation.wazuh.com/current/installation-guide/wazuh-agent/wazuh-agent-package-linux.html',
      docTitle: 'Official Wazuh documentation: Install Wazuh agent on Linux',
    };

    // Linux RHEL / CentOS / Rocky / Alma / Fedora (RPM/YUM)
    const linuxRpmInstructions: PlatformInstructions = {
      id: 'linux-rpm',
      name: 'RHEL / CentOS / Rocky / Alma / Fedora',
      badge: 'RPM / YUM Package Manager',
      packageUrl: 'https://packages.wazuh.com/4.x/yum/',
      packageName: 'wazuh-agent',
      steps: [
        {
          step: 1,
          title: 'Import official Wazuh GPG key',
          command: `sudo rpm --import https://packages.wazuh.com/key/GPG-KEY-WAZUH`,
          description: 'Imports the RPM GPG key.',
        },
        {
          step: 2,
          title: 'Add Wazuh YUM repository',
          command: `printf "[wazuh]\\nname=Wazuh repository\\nbaseurl=https://packages.wazuh.com/4.x/yum/\\ngpgcheck=1\\ngpgkey=https://packages.wazuh.com/key/GPG-KEY-WAZUH\\nenabled=1\\n" | sudo tee /etc/yum.repos.d/wazuh.repo`,
          description: 'Adds the official YUM repository file.',
        },
        {
          step: 3,
          title: 'Install Wazuh Agent with Manager variables',
          command: `sudo WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar} yum install -y wazuh-agent`,
          description: 'Installs the package via YUM/DNF.',
        },
        {
          step: 4,
          title: 'Import generated Agent Authentication Key',
          command: `sudo /var/ossec/bin/manage_agents -i "${authKey}"`,
          description: 'Imports credentials into the agent keystore.',
        },
        {
          step: 5,
          title: 'Enable and start the systemd service',
          command: `sudo systemctl daemon-reload && sudo systemctl enable wazuh-agent && sudo systemctl restart wazuh-agent`,
          description: 'Starts the agent service.',
        },
      ],
      oneLinerCommand: `sudo rpm --import https://packages.wazuh.com/key/GPG-KEY-WAZUH && printf "[wazuh]\\nname=Wazuh repository\\nbaseurl=https://packages.wazuh.com/4.x/yum/\\ngpgcheck=1\\ngpgkey=https://packages.wazuh.com/key/GPG-KEY-WAZUH\\nenabled=1\\n" | sudo tee /etc/yum.repos.d/wazuh.repo && sudo WAZUH_MANAGER='${managerAddress}' WAZUH_AGENT_NAME='${agentName}'${groupVar} yum install -y wazuh-agent && sudo /var/ossec/bin/manage_agents -i "${authKey}" && sudo systemctl daemon-reload && sudo systemctl enable wazuh-agent && sudo systemctl restart wazuh-agent`,
      docUrl: 'https://documentation.wazuh.com/current/installation-guide/wazuh-agent/wazuh-agent-package-linux.html',
      docTitle: 'Official Wazuh documentation: Install Wazuh agent on Linux',
    };

    // Windows (MSI / PowerShell Admin)
    const winMsiPkg = `wazuh-agent-${version}-1.msi`;
    const winMsiUrl = `https://packages.wazuh.com/4.x/windows/${winMsiPkg}`;
    const winInstructions: PlatformInstructions = {
      id: 'windows',
      name: 'Microsoft Windows',
      badge: 'PowerShell (Run as Administrator)',
      packageUrl: winMsiUrl,
      packageName: winMsiPkg,
      steps: [
        {
          step: 1,
          title: 'Download and install Wazuh MSI package via PowerShell',
          command: `Invoke-WebRequest -Uri "${winMsiUrl}" -OutFile "\$env:temp\\${winMsiPkg}"; msiexec.exe /i "\$env:temp\\${winMsiPkg}" /q WAZUH_MANAGER="${managerAddress}" WAZUH_AGENT_NAME="${agentName}"${winGroupVar}`,
          description: 'Downloads the official MSI package and executes silent installation with Manager variables.',
        },
        {
          step: 2,
          title: 'Import generated Agent Authentication Key',
          command: `& "C:\\Program Files (x86)\\ossec-agent\\manage_agents.exe" -i "${authKey}"`,
          description: 'Injects the pre-generated agent key into the Windows agent registry.',
        },
        {
          step: 3,
          title: 'Start the Wazuh Windows Service',
          command: `NET START WazuhSvc`,
          description: 'Starts the background Wazuh service.',
        },
      ],
      oneLinerCommand: `Invoke-WebRequest -Uri "${winMsiUrl}" -OutFile "\$env:temp\\${winMsiPkg}"; msiexec.exe /i "\$env:temp\\${winMsiPkg}" /q WAZUH_MANAGER="${managerAddress}" WAZUH_AGENT_NAME="${agentName}"${winGroupVar}; & "C:\\Program Files (x86)\\ossec-agent\\manage_agents.exe" -i "${authKey}"; NET START WazuhSvc`,
      docUrl: 'https://documentation.wazuh.com/current/installation-guide/wazuh-agent/wazuh-agent-package-windows.html',
      docTitle: 'Official Wazuh documentation: Install Wazuh agent on Windows',
    };

    return {
      agent: {
        id: agentId,
        name: agentName,
        ip,
        group,
        key,
      },
      manager: {
        address: managerAddress,
        version,
      },
      instructions: {
        macos: {
          arm64: macArmInstructions,
          intel64: macIntelInstructions,
        },
        linux: {
          deb: linuxDebInstructions,
          rpm: linuxRpmInstructions,
        },
        windows: winInstructions,
      },
    };
  }
}

export const deploymentService = new DeploymentService();
