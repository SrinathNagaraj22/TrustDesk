import { apiClient, getApiBaseUrl, getAuthToken } from './client';
import { normalizeDraft, normalizeTriage } from './normalizers';

export const aiApi = {
  async triageTicket(ticketId) {
    const response = await apiClient.post(
      `/api/tickets/${encodeURIComponent(ticketId)}/triage`
    );
    return normalizeTriage(response.data);
  },

  async generateDraft(ticketId, options = {}) {
    const response = await apiClient.post(
      `/api/tickets/${encodeURIComponent(ticketId)}/draft`,
      options
    );
    return normalizeDraft(response.data);
  },

  async generateDraftStream(ticketId, onChunk) {
    const token = getAuthToken();

    const response = await fetch(
      `${getApiBaseUrl()}/api/tickets/${encodeURIComponent(ticketId)}/draft/stream`,
      {
        method: 'POST',
        headers: {
          Accept: 'text/event-stream',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Streaming failed: HTTP ${response.status}`);
    }

    if (!response.body) {
      throw new Error('Streaming response body unavailable');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    try {
      while (true) {
        const { value, done } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() || '';

        for (const event of events) {
          const data = event
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).replace(/^ /, ''))
            .join('\n');

          if (!data || data === '[DONE]') continue;

          fullText += data;

          console.log(
          'CHUNK RECEIVED:',
          new Date().toISOString(),
          data
      );

      onChunk(fullText);
        }
      }

      buffer += decoder.decode();

      if (buffer.trim()) {
        const data = buffer
          .split(/\r?\n/)
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).replace(/^ /, ''))
          .join('\n');

        if (data && data !== '[DONE]') {
          fullText += data;
          onChunk(fullText);
        }
      }

      return fullText;
    } finally {
      reader.releaseLock();
    }
  },
};