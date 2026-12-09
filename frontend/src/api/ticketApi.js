import { apiClient } from './client';
import { normalizeTicket, unwrapList, unwrapObject } from './normalizers';

/**
 * Ticket API Module
 * Endpoints:
 * - GET /api/tickets
 * - GET /api/tickets/{ticketId}
 */
export const ticketApi = {
  async getTickets() {
    const response = await apiClient.get('/api/tickets');
    const list = unwrapList(response.data, ['tickets', 'items', 'data']);
    return list.map(normalizeTicket).filter(Boolean);
  },

  async getTicketById(ticketId) {
    const response = await apiClient.get(`/api/tickets/${encodeURIComponent(ticketId)}`);
    const raw = unwrapObject(response.data, ['ticket', 'data', 'result']);
    return normalizeTicket(raw);
  },
};
