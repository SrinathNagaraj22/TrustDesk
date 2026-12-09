import { apiClient } from './client';
import { normalizeAction, unwrapList, unwrapObject } from './normalizers';

export const actionApi = {
  async getTicketActions(ticketId) {
    const response = await apiClient.get(
      `/api/tickets/${encodeURIComponent(ticketId)}/actions`
    );

    return unwrapList(response.data, ['actions', 'items', 'data'])
      .map(normalizeAction)
      .filter(Boolean);
  },

  async getAllActions() {
    const response = await apiClient.get('/api/actions');

    return unwrapList(response.data, ['actions', 'items', 'data', 'results'])
      .map(normalizeAction)
      .filter(Boolean);
  },

  async createAction(ticketId, payload) {
    const requestPayload = {
      ...payload,
      idempotencyKey: payload.idempotencyKey || crypto.randomUUID(),
    };

    const response = await apiClient.post(
      `/api/tickets/${encodeURIComponent(ticketId)}/actions`,
      requestPayload
    );

    return normalizeAction(
      unwrapObject(response.data, ['action', 'data', 'result'])
    );
  },

  async approveAction(actionId, payload = {}) {
    const response = await apiClient.post(
      `/api/actions/${encodeURIComponent(actionId)}/approve`,
      payload
    );

    return normalizeAction(
      unwrapObject(response.data, ['action', 'data', 'result'])
    );
  },

  async rejectAction(actionId, payload = {}) {
    const response = await apiClient.post(
      `/api/actions/${encodeURIComponent(actionId)}/reject`,
      payload
    );

    return normalizeAction(
      unwrapObject(response.data, ['action', 'data', 'result'])
    );
  },

  async executeAction(actionId) {
    const response = await apiClient.post(
      `/api/actions/${encodeURIComponent(actionId)}/execute`
    );

    return normalizeAction(
      unwrapObject(response.data, ['action', 'data', 'result'])
    );
  },
};