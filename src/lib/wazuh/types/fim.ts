export type FimEventType = 'modified' | 'added' | 'deleted';

export interface FimEvent {
  id: string;
  timestamp: string;
  agent_id: string;
  agent_name: string;
  file_path: string;
  event_type: FimEventType;
  size_bytes?: number;
  permissions?: string;
  user_name?: string;
  group_name?: string;
  md5_before?: string;
  md5_after?: string;
  sha256_before?: string;
  sha256_after?: string;
  inode?: number;
}

export interface FimSummary {
  total_events: number;
  modified: number;
  added: number;
  deleted: number;
  monitored_paths_count: number;
}
