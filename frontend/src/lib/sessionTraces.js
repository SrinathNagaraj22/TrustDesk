/**
 * Captures real trace metadata returned by live backend AI operations
 * (POST /api/tickets/{id}/triage, POST /api/tickets/{id}/draft, action mutations)
 * during the active session without inventing or fabricating synthetic traces.
 */

const listeners = new Set();
let sessionTraces = [];

export function recordSessionTrace(entry) {
  if (!entry) return;
  const record = {
    runId: entry.runId || `session-${Date.now()}`,
    ticketId: entry.ticketId || '—',
    runType: entry.runType || 'AI Operation',
    retrievedDocumentIds: Array.isArray(entry.retrievedDocumentIds)
      ? entry.retrievedDocumentIds
      : [],
    toolActions: Array.isArray(entry.toolActions) ? entry.toolActions : [],
    guardrailResults: entry.guardrailResults ?? null,
    status: entry.status || 'Completed',
    timestamp: entry.timestamp || new Date().toISOString(),
    stagesCompleted: entry.stagesCompleted || [],
    raw: entry.raw || null,
  };
  sessionTraces = [record, ...sessionTraces].slice(0, 100);
  listeners.forEach((fn) => fn(sessionTraces));
}

export function getSessionTraces() {
  return sessionTraces;
}

export function subscribeSessionTraces(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
