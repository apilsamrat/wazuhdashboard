/**
 * Centralized Wazuh API endpoint definitions.
 * All API paths must be defined here to avoid scattered strings across the application.
 */

export const WAZUH_ENDPOINTS = {
  // Authentication
  AUTH: '/security/user/authenticate',

  // Agents
  AGENTS: '/agents',
  AGENT_BY_ID: (id: string) => `/agents/${encodeURIComponent(id)}`,
  AGENT_KEY: (id: string) => `/agents/${encodeURIComponent(id)}/key`,

  // Groups
  GROUPS: '/groups',
  GROUP_BY_ID: (id: string) => `/groups/${encodeURIComponent(id)}`,
  AGENT_GROUP: (agentId: string, groupId: string) =>
    `/agents/${encodeURIComponent(agentId)}/group/${encodeURIComponent(groupId)}`,

  // Security & Users
  SECURITY_USERS: '/security/users',
  SECURITY_USER_BY_ID: (id: string | number) => `/security/users/${encodeURIComponent(id)}`,

  // Future endpoints placeholder definitions
  MANAGER_STATUS: '/manager/status',
  MANAGER_LOGS: '/manager/logs',
  AGENT_RESTART: (id: string) => `/agents/${encodeURIComponent(id)}/restart`,
  SYSCHECK: '/syscheck',
  ROOTCHECK_BY_AGENT: (id: string) => `/rootcheck/${encodeURIComponent(id)}`,
  SYSCHECK_BY_AGENT: (id: string) => `/syscheck/${encodeURIComponent(id)}`,
  SCA_BY_AGENT: (id: string) => `/sca/${encodeURIComponent(id)}`,
  SCA_CHECKS_BY_AGENT: (agentId: string, policyId: string) =>
    `/sca/${encodeURIComponent(agentId)}/checks/${encodeURIComponent(policyId)}`,
  SYSCOLLECTOR_PROCESSES: (id: string) => `/syscollector/${encodeURIComponent(id)}/processes`,
  SYSCOLLECTOR_PORTS: (id: string) => `/syscollector/${encodeURIComponent(id)}/ports`,
  RULES: '/rules',
} as const;
