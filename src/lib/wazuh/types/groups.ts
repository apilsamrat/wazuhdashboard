export interface WazuhGroup {
  name: string;
  count: number;
  mergedSum?: string;
  configSum?: string;
}

export interface CreateGroupPayload {
  group_id: string;
}
