import { wazuhClient } from '../client';
import { WAZUH_ENDPOINTS } from '../endpoints';
import { WazuhApiError } from '../errors';
import type { WazuhListResponse } from '../types/common';
import type { WazuhGroup } from '../types/groups';

export class GroupsService {
  /**
   * Retrieves all agent groups from Wazuh Manager.
   * Calls GET /groups.
   */
  public async getGroups(): Promise<WazuhGroup[]> {
    const result = await wazuhClient.get<WazuhListResponse<WazuhGroup>>(
      WAZUH_ENDPOINTS.GROUPS
    );

    return result.affected_items || [];
  }

  /**
   * Creates a new agent group.
   * Calls POST /groups.
   */
  public async createGroup(groupId: string): Promise<{ group_id: string; message: string }> {
    const cleanId = groupId.trim();
    if (!cleanId) {
      throw new WazuhApiError('Group ID cannot be empty.', 400);
    }

    await wazuhClient.post(WAZUH_ENDPOINTS.GROUPS, {
      group_id: cleanId,
    });

    return {
      group_id: cleanId,
      message: `Group '${cleanId}' created successfully.`,
    };
  }

  /**
   * Deletes an agent group.
   * Calls DELETE /groups?groups_list=<groupId>.
   */
  public async deleteGroup(groupId: string): Promise<{ group_id: string; message: string }> {
    await wazuhClient.delete(WAZUH_ENDPOINTS.GROUPS, {
      params: { groups_list: groupId },
    });

    return {
      group_id: groupId,
      message: `Group '${groupId}' deleted successfully.`,
    };
  }

  /**
   * Assigns an agent to a group.
   * Calls PUT /agents/{agent_id}/group/{group_id}.
   */
  public async assignAgentToGroup(
    agentId: string,
    groupId: string
  ): Promise<{ agentId: string; groupId: string; message: string }> {
    await wazuhClient.put(WAZUH_ENDPOINTS.AGENT_GROUP(agentId, groupId));

    return {
      agentId,
      groupId,
      message: `Agent ${agentId} assigned to group '${groupId}' successfully.`,
    };
  }

  /**
   * Removes an agent from a group.
   * Calls DELETE /agents/{agent_id}/group/{group_id}.
   */
  public async removeAgentFromGroup(
    agentId: string,
    groupId: string
  ): Promise<{ agentId: string; groupId: string; message: string }> {
    await wazuhClient.delete(WAZUH_ENDPOINTS.AGENT_GROUP(agentId, groupId));

    return {
      agentId,
      groupId,
      message: `Agent ${agentId} removed from group '${groupId}' successfully.`,
    };
  }
}

export const groupsService = new GroupsService();
