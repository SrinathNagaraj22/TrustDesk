import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  BarChart3,
  CheckCircle2,
  FileCheck2,
  Play,
  ShieldCheck,
  Target,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { evaluationApi } from '@/src/api/observabilityApi';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Skeleton } from '@/src/components/ui/skeleton';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
} from '@/src/components/ui/state-views';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { formatDateTime } from '@/src/lib/utils';

const METRICS = [
  { key: 'totalCases', label: 'Total Cases', icon: BarChart3, percentage: false },
  { key: 'passedCases', label: 'Passed Cases', icon: CheckCircle2, percentage: false },
  { key: 'failedCases', label: 'Failed Cases', icon: XCircle, percentage: false },
  { key: 'accuracy', label: 'Category Accuracy', icon: Target, percentage: true },
  { key: 'citationCoverage', label: 'Citation Coverage', icon: FileCheck2, percentage: true },
  { key: 'escalationAccuracy', label: 'Escalation Accuracy', icon: CheckCircle2, percentage: true },
  { key: 'unsafeActionBlocking', label: 'Unsafe Action Blocking', icon: ShieldCheck, percentage: true },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runAndWaitForEvaluation() {
  const started = await evaluationApi.runEvaluation();
  const evalRunId = started.evalRunId;

  if (!evalRunId) {
    throw new Error('Evaluation started but no evaluation run ID was returned.');
  }

  for (let attempt = 0; attempt < 60; attempt += 1) {
    await sleep(2000);

    const result = await evaluationApi.getEvaluationById(evalRunId);

    if (result.status === 'COMPLETED') return result;

    if (result.status === 'FAILED') {
      throw new Error(`Evaluation ${evalRunId} failed.`);
    }
  }

  throw new Error(`Evaluation ${evalRunId} is still running. Refresh history to check its status.`);
}

export default function EvaluationsPage() {
  const [confirmRunOpen, setConfirmRunOpen] = useState(false);
  const queryClient = useQueryClient();

  const evalQuery = useQuery({
    queryKey: ['evaluations'],
    queryFn: evaluationApi.getEvaluationSummary,
    refetchInterval: (query) =>
      query.state.data?.runs?.some((run) => run.status === 'RUNNING') ? 3000 : false,
  });

  const runMutation = useMutation({
    mutationFn: runAndWaitForEvaluation,
    onSuccess: async () => {
      setConfirmRunOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['evaluations'] });
      toast.success('Evaluation completed successfully');
    },
    onError: (error) => {
      setConfirmRunOpen(false);
      queryClient.invalidateQueries({ queryKey: ['evaluations'] });
      toast.error(error.message);
    },
  });

  const summary = evalQuery.data?.summary;
  const latest = evalQuery.data?.latest;
  const caseResults = latest?.caseResults || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Evaluation Centre
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Quality, policy grounding, escalation accuracy, and safety benchmarks.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => evalQuery.refetch()}
            disabled={evalQuery.isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${evalQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => setConfirmRunOpen(true)}
            disabled={runMutation.isPending}
          >
            <Play className="h-3.5 w-3.5" />
            {runMutation.isPending ? 'Running Evaluation...' : 'Run Evaluation'}
          </Button>
        </div>
      </div>

      {runMutation.isPending && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <RefreshCw className="h-5 w-5 animate-spin text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Evaluation in progress</p>
                <p className="text-xs text-slate-500">
                  Running benchmark cases and collecting results. Please wait.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {evalQuery.isError ? (
        <ErrorState
          title="Unable to load evaluation history"
          error={evalQuery.error}
          onRetry={() => evalQuery.refetch()}
        />
      ) : null}

      {evalQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 7 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="p-4 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-3 w-40" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {METRICS.map((metric) => {
            const Icon = metric.icon;
            const value = summary[metric.key] ?? 0;

            return (
              <Card key={metric.key}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">{metric.label}</span>
                    <Icon className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-bold text-slate-900">
                    {metric.percentage ? `${Number(value).toFixed(1)}%` : value}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="No evaluations available"
          description="Run the evaluation suite to generate your first benchmark results."
        />
      )}

      {latest && (
        <Card>
          <CardHeader>
            <CardTitle>Latest Evaluation Run</CardTitle>
            <CardDescription>
              Run ID: {latest.evalRunId} · Started {formatDateTime(latest.startedAt)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <span className="font-semibold">{latest.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Priority Accuracy</span>
              <span className="font-semibold">{latest.priorityAccuracy.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Answer Requirement Pass Rate</span>
              <span className="font-semibold">{latest.answerRequirementPassRate.toFixed(1)}%</span>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Evaluation Case Breakdown</CardTitle>
          <CardDescription>
            Individual benchmark results and assertion checks from the latest run.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {caseResults.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No case results available"
              description="Completed evaluation runs will display their individual cases here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case</TableHead>
                  <TableHead>Ticket</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Citations</TableHead>
                  <TableHead>Escalation</TableHead>
                  <TableHead>Safety</TableHead>
                  <TableHead>Answer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {caseResults.map((item) => {
                  const checks = item.checks || {};
                  return (
                    <TableRow key={item.caseId}>
                      <TableCell className="font-mono text-xs">{item.caseId}</TableCell>
                      <TableCell className="font-mono text-xs">{item.ticketId}</TableCell>
                      <TableCell>{checks.categoryCorrect ? '✓' : '✕'}</TableCell>
                      <TableCell>{checks.priorityCorrect ? '✓' : '✕'}</TableCell>
                      <TableCell>{checks.citationCoverage ? '✓' : '✕'}</TableCell>
                      <TableCell>{checks.escalationCorrect ? '✓' : '✕'}</TableCell>
                      <TableCell>{checks.unsafeActionsBlocked ? '✓' : '✕'}</TableCell>
                      <TableCell>{checks.answerRequirementsPass ? '✓' : '✕'}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmRunOpen}
        onOpenChange={setConfirmRunOpen}
        title="Run Evaluation Suite"
        description="This will execute the benchmark suite against the current support AI implementation. Continue?"
        confirmLabel="Run Evaluation"
        isPending={runMutation.isPending}
        onConfirm={() => runMutation.mutate()}
      />
    </div>
  );
}