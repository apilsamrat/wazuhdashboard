export interface WazuhDaemonStatus {
  name: string;
  status: 'running' | 'stopped' | 'restarting';
  description: string;
}

export interface WazuhClusterNode {
  name: string;
  type: 'master' | 'worker';
  version: string;
  ip: string;
  status: 'active' | 'disconnected';
}

export interface WazuhManagerHealth {
  status: 'online' | 'degraded' | 'offline';
  version: string;
  compilation_date: string;
  openssl_version: string;
  node_name: string;
  cluster_name: string;
  daemons: WazuhDaemonStatus[]; 
  nodes: WazuhClusterNode[];
}

export interface WazuhIndexerHealth {
  status: 'green' | 'yellow' | 'red';
  engine: string;
  cluster_name: string;
  nodes_count: number;
  indices_count: number;
  shards_count: number;
  docs_count: number;
  storage_bytes: number;
  storage_formatted: string;
  jvm_heap_used_percent: number;
}

export interface WazuhSystemHealth {
  manager: WazuhManagerHealth;
  indexer: WazuhIndexerHealth;
  sca_compliance_score: number;
  fim_files_monitored: number;
  timestamp: string;
}
