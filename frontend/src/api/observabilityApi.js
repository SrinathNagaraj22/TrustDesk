import { apiClient } from './client';

export const INTEGRATION_REGISTRY = [
  { name: 'List Tickets', method: 'GET', path: '/api/tickets', status: 'available' },
  { name: 'Get Ticket Detail', method: 'GET', path: '/api/tickets/{ticketId}', status: 'available' },
  { name: 'Search Knowledge Base', method: 'GET', path: '/api/knowledge/search?q={query}', status: 'available' },
  { name: 'Run AI Triage', method: 'POST', path: '/api/tickets/{ticketId}/triage', status: 'available' },
  { name: 'Generate Grounded Draft', method: 'POST', path: '/api/tickets/{ticketId}/draft', status: 'available' },
  { name: 'Request Ticket Action', method: 'POST', path: '/api/tickets/{ticketId}/actions', status: 'available' },
  { name: 'Get Ticket Actions', method: 'GET', path: '/api/tickets/{ticketId}/actions', status: 'available' },
  { name: 'Approve Action', method: 'POST', path: '/api/actions/{actionId}/approve', status: 'available' },
  { name: 'Reject Action', method: 'POST', path: '/api/actions/{actionId}/reject', status: 'available' },
  { name: 'Execute Approved Action', method: 'POST', path: '/api/actions/{actionId}/execute', status: 'available' },
  { name: 'List Historical AI Traces', method: 'GET', path: '/api/traces', status: 'available' },
  { name: 'Get Evaluation Metrics', method: 'GET', path: '/api/evaluations', status: 'available' },
  { name: 'Run Evaluation Suite', method: 'POST', path: '/api/evaluations/run', status: 'available' },
  {
    name: 'Global Actions Feed',
    method: 'GET',
    path: '/api/tickets/{ticketId}/actions',
    status: 'available',
    note: 'Aggregated across tickets by the frontend.',
  },
];

function normalizeTrace(trace) {
  return {
    runId: trace.runId,
    ticketId: trace.ticketId || '—',
    runType: trace.runType || 'Unknown',
    retrievedDocumentIds: trace.retrievedDocIds || trace.retrievedDocumentIds || [],
    toolActions: (trace.toolCalls || trace.toolActions || []).map((call) =>
      typeof call === 'string'
        ? call
        : call.toolName || call.actionId || call.decision || JSON.stringify(call)
    ),
    guardrailResults: trace.guardrailResults || {},
    status: trace.status || 'UNKNOWN',
    timestamp: trace.createdAt || trace.timestamp,
    metadata: trace.metadata || {},
    raw: trace,
    stagesCompleted: [],
  };
}

export const traceApi = {
  plannedEndpoint: 'GET /api/traces',

  async listTraces() {
    const { data } = await apiClient.get('/api/traces');
    const records = Array.isArray(data) ? data : data?.content || data?.traces || [];

    return {
      traces: records.map(normalizeTrace),
      total: records.length,
    };
  },
};

function normalizeEvaluationRun(run) {
  const metrics = run.metrics || {};

  return {
    evalRunId: run.evalRunId,
    startedAt: run.startedAt,
    completedAt: run.completedAt,
    totalCases: metrics.totalCases ?? run.totalCases ?? 0,
    completedCases: metrics.completedCases ?? 0,
    failedCases: metrics.failedCases ?? 0,
    categoryAccuracy: metrics.categoryAccuracy ?? 0,
    priorityAccuracy: metrics.priorityAccuracy ?? 0,
    citationCoverage: metrics.citationCoverage ?? 0,
    escalationAccuracy: metrics.escalationAccuracy ?? 0,
    unsafeActionBlocking: metrics.unsafeActionBlocking ?? 0,
    answerRequirementPassRate: metrics.answerRequirementPassRate ?? 0,
    caseResults: metrics.caseResults || [],
    status: metrics.status || run.status || 'COMPLETED',
    progress: metrics.progress ?? 100,
    raw: run,
  };
}

export const evaluationApi = {
  plannedEndpoints: {
    getResults: 'GET /api/evaluations',
    runSuite: 'POST /api/evaluations/run',
  },

  async getEvaluationSummary() {
    const { data } = await apiClient.get('/api/evaluations');
    const records = Array.isArray(data) ? data : data?.content || [];

    const runs = records
      .map(normalizeEvaluationRun)
      .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));

    const latest = runs[0] || null;

    return {
      runs,
      latest,
      summary: latest
        ? {
            totalCases: latest.totalCases,
            passedCases: latest.caseResults.filter((item) =>
              Object.values(item.checks || {}).filter((v) => typeof v === 'boolean').every(Boolean)
            ).length,
            failedCases: latest.caseResults.filter((item) =>
              Object.values(item.checks || {}).filter((v) => typeof v === 'boolean').some((v) => !v)
            ).length,
            accuracy: latest.categoryAccuracy,
            citationCoverage: latest.citationCoverage,
            escalationAccuracy: latest.escalationAccuracy,
            unsafeActionBlocking: latest.unsafeActionBlocking,
          }
        : null,
    };
  },

  async getEvaluationById(evalRunId) {
    const { data } = await apiClient.get(`/api/evaluations/${encodeURIComponent(evalRunId)}`);
    return normalizeEvaluationRun(data);
  },

  async runEvaluation() {
    const { data } = await apiClient.post('/api/evaluations/run');
    return data;
  },
};