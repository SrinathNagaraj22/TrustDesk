import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Circle,
  RefreshCw,
} from 'lucide-react';
import { traceApi } from '@/src/api/observabilityApi';
import {
  getSessionTraces,
  subscribeSessionTraces,
} from '@/src/lib/sessionTraces';
import { cn, formatDateTime } from '@/src/lib/utils';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { ActionStatusTag } from '@/src/components/ui/status-badge';
import {
  EmptyState,
  ErrorState,
} from '@/src/components/ui/state-views';

const PIPELINE_STAGES = [
  'Ticket Received',
  'Context Loaded',
  'Knowledge Retrieved',
  'Input Guardrails',
  'AI Triage',
  'Draft Generation',
  'Citation Validation',
  'Action Recommendation',
  'Human Approval',
  'Execution',
];

export default function TracesPage() {
  const [sessionTraces, setSessionTraces] = useState(getSessionTraces);
  const [selectedTrace, setSelectedTrace] = useState(null);

  useEffect(() => {
    return subscribeSessionTraces(setSessionTraces);
  }, []);

  const tracesQuery = useQuery({
    queryKey: ['ai-traces'],
    queryFn: traceApi.listTraces,
    refetchInterval: 10000,
  });

  const backendTraces = tracesQuery.data?.traces || [];

  const allTraces = [
    ...backendTraces,
    ...sessionTraces.filter(
      (session) => !backendTraces.some((backend) => backend.runId === session.runId)
    ),
  ].sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

  useEffect(() => {
    if (allTraces.length > 0) {
      setSelectedTrace((current) =>
        current
          ? allTraces.find((trace) => trace.runId === current.runId) || allTraces[0]
          : allTraces[0]
      );
    } else {
      setSelectedTrace(null);
    }
  }, [tracesQuery.data, sessionTraces]);

  const completedStages = new Set(selectedTrace?.stagesCompleted || []);
  const guardrails = selectedTrace?.guardrailResults || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">AI Traces</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Historical decision observability across retrieval, guardrails, triage, drafting, and execution.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => tracesQuery.refetch()}
          disabled={tracesQuery.isFetching}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${tracesQuery.isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {tracesQuery.isError ? (
        <ErrorState
          title="Unable to load historical traces"
          error={tracesQuery.error}
          onRetry={() => tracesQuery.refetch()}
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>TrustDesk AI Execution Pipeline</CardTitle>
          <CardDescription>
            {selectedTrace
              ? `Inspecting Run ${selectedTrace.runId} · Ticket ${selectedTrace.ticketId} (${selectedTrace.runType})`
              : 'Select a trace run below to inspect completed pipeline stages.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
            {PIPELINE_STAGES.map((stage, index) => {
              const isCompleted = completedStages.has(stage);

              return (
                <div key={stage} className="flex items-center gap-1.5">
                  <div
                    className={cn(
                      'flex-1 rounded-md border p-2.5 min-h-[68px] flex flex-col justify-between',
                      isCompleted
                        ? 'border-blue-300 bg-blue-50/70 text-blue-950'
                        : 'border-slate-200 bg-slate-50/60 text-slate-600'
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10px] text-slate-400">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {isCompleted ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-slate-300" />
                      )}
                    </div>
                    <div className="text-[11px] font-semibold leading-tight mt-1">{stage}</div>
                  </div>
                  {index < PIPELINE_STAGES.length - 1 && (
                    <ArrowRight className="hidden lg:block h-3.5 w-3.5 text-slate-300 shrink-0 -mx-1" />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recorded Trace Runs</CardTitle>
          <CardDescription>
            Persistent backend traces combined with browser-session activity.
            {` ${backendTraces.length} historical backend records.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {tracesQuery.isLoading ? (
            <div className="p-6 text-sm text-slate-500">Loading historical traces...</div>
          ) : allTraces.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No trace runs recorded yet"
              description="Run AI triage, generate a draft, or request an action to create trace records."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Run ID</TableHead>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Run Type</TableHead>
                  <TableHead>Retrieved Documents</TableHead>
                  <TableHead>Tool Actions</TableHead>
                  <TableHead>Guardrails</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allTraces.map((trace) => {
                  const isSelected = selectedTrace?.runId === trace.runId;

                  return (
                    <TableRow
                      key={trace.runId}
                      onClick={() => setSelectedTrace(trace)}
                      className={cn('cursor-pointer', isSelected && 'bg-blue-50/50')}
                    >
                      <TableCell className="font-mono text-xs">{trace.runId}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {trace.ticketId !== '—' ? (
                          <Link
                            to={`/tickets/${encodeURIComponent(trace.ticketId)}`}
                            onClick={(event) => event.stopPropagation()}
                            className="text-blue-700 hover:underline"
                          >
                            {trace.ticketId}
                          </Link>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-xs">{trace.runType}</TableCell>
                      <TableCell className="font-mono text-xs text-slate-600">
                        {trace.retrievedDocumentIds?.length
                          ? trace.retrievedDocumentIds.join(', ')
                          : '—'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {trace.toolActions?.length ? trace.toolActions.join(', ') : '—'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {trace.guardrailResults
                          ? JSON.stringify(trace.guardrailResults)
                          : '—'}
                      </TableCell>
                      <TableCell>
                        <ActionStatusTag status={trace.status} />
                      </TableCell>
                      <TableCell className="font-mono text-xs whitespace-nowrap">
                        {formatDateTime(trace.timestamp)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {selectedTrace && (
        <Card>
          <CardHeader>
            <CardTitle>Trace Details</CardTitle>
            <CardDescription>{selectedTrace.runId}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold mb-2">Guardrail Results</h3>
              <pre className="rounded-md bg-slate-900 p-4 text-xs text-slate-100 overflow-x-auto">
                {JSON.stringify(guardrails, null, 2)}
              </pre>
            </div>
            <div>
              <h3 className="text-sm font-semibold mb-2">Trace Metadata</h3>
              <pre className="rounded-md bg-slate-900 p-4 text-xs text-slate-100 overflow-x-auto">
                {JSON.stringify(selectedTrace.metadata || {}, null, 2)}
              </pre>
            </div>
            {selectedTrace.ticketId && selectedTrace.ticketId !== '—' && (
              <Button size="sm" variant="outline" asChild>
                <Link to={`/tickets/${encodeURIComponent(selectedTrace.ticketId)}`}>
                  Open Related Ticket
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}