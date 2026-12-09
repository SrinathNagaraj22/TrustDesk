import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Play,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { ticketApi } from '@/src/api/ticketApi';
import { actionApi } from '@/src/api/actionApi';
import { getApiBaseUrl } from '@/src/api/client';
import {
  canExecuteAction,
  isActionPendingApproval,
  normalizeActionStatus,
} from '@/src/api/normalizers';
import { recordSessionTrace } from '@/src/lib/sessionTraces';
import { formatDateTime } from '@/src/lib/utils';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Textarea } from '@/src/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/src/components/ui/sheet';
import { Skeleton } from '@/src/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { ActionStatusTag, RiskTag } from '@/src/components/ui/status-badge';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from '@/src/components/ui/state-views';

export default function ApprovalsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [statusTab, setStatusTab] = useState('pending');
  const [selectedActionId, setSelectedActionId] = useState(
    searchParams.get('actionId') || null
  );
  const [confirmMode, setConfirmMode] = useState(null); // 'approve' | 'reject' | 'execute' | null
  const [reviewNote, setReviewNote] = useState('');
  const [lastExecutionResult, setLastExecutionResult] = useState(null);

  const ticketsQuery = useQuery({
  queryKey: ['tickets'],
  queryFn: ticketApi.getTickets,
  retry: 1,
  });

  const tickets = ticketsQuery.data || [];

  const actionsQuery = useQuery({
  queryKey: ['all-actions'],
  queryFn: actionApi.getAllActions,
  enabled: true,
  retry: 1,
  });

  const allActions = actionsQuery.data || [];

  useEffect(() => {
    const paramId = searchParams.get('actionId');
    if (paramId) {
      setSelectedActionId(paramId);
    }
  }, [searchParams]);

  const selectedAction = useMemo(() => {
    if (!selectedActionId) return null;
    return allActions.find((a) => a.id === selectedActionId) || null;
  }, [allActions, selectedActionId]);

  const ticketDetailQuery = useQuery({
    queryKey: ['ticket', selectedAction?.ticketId],
    queryFn: () => ticketApi.getTicketById(selectedAction.ticketId),
    enabled: Boolean(selectedAction?.ticketId),
  });

  const filteredActions = useMemo(() => {
    return allActions.filter((a) => {
      const norm = normalizeActionStatus(a.status);
      if (statusTab === 'pending') return isActionPendingApproval(a.status);
      if (statusTab === 'approved') return norm === 'Approved';
      if (statusTab === 'rejected') return norm === 'Rejected';
      if (statusTab === 'executed') return norm === 'Executed';
      return true;
    });
  }, [allActions, statusTab]);

  const counts = useMemo(() => {
    return {
      pending: allActions.filter((a) => isActionPendingApproval(a.status)).length,
      approved: allActions.filter((a) => normalizeActionStatus(a.status) === 'Approved').length,
      rejected: allActions.filter((a) => normalizeActionStatus(a.status) === 'Rejected').length,
      executed: allActions.filter((a) => normalizeActionStatus(a.status) === 'Executed').length,
      all: allActions.length,
    };
  }, [allActions]);

  function refreshAll(ticketId) {
    queryClient.invalidateQueries({ queryKey: ['all-actions'] });
    if (ticketId) {
      queryClient.invalidateQueries({ queryKey: ['ticket-actions', ticketId] });
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
    }
    queryClient.invalidateQueries({ queryKey: ['tickets'] });
  }

  const approveMutation = useMutation({
    mutationFn: () =>
      actionApi.approveAction(selectedAction.id, reviewNote ? { reason: reviewNote } : {}),
    onSuccess: (updated) => {
      setConfirmMode(null);
      setReviewNote('');
      refreshAll(selectedAction.ticketId);
      recordSessionTrace({
        ticketId: selectedAction.ticketId,
        runType: 'Human Approval',
        toolActions: [selectedAction.toolName],
        status: updated?.status || 'Approved',
        stagesCompleted: ['Human Approval'],
        raw: updated?.raw,
      });
      toast.success(
        `Action ${selectedAction.id} approved. You may now execute it separately.`
      );
    },
    onError: (err) => {
      toast.error(`Approval failed: ${err.message}`);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () =>
      actionApi.rejectAction(selectedAction.id, reviewNote ? { reason: reviewNote } : {}),
    onSuccess: (updated) => {
      setConfirmMode(null);
      setReviewNote('');
      refreshAll(selectedAction.ticketId);
      recordSessionTrace({
        ticketId: selectedAction.ticketId,
        runType: 'Human Rejection',
        toolActions: [selectedAction.toolName],
        status: updated?.status || 'Rejected',
        stagesCompleted: ['Human Approval'],
        raw: updated?.raw,
      });
      toast.success(`Action ${selectedAction.id} rejected.`);
    },
    onError: (err) => {
      toast.error(`Rejection failed: ${err.message}`);
    },
  });

  const executeMutation = useMutation({
    mutationFn: () => {
      if (!canExecuteAction(selectedAction?.status)) {
        return Promise.reject(
          new Error('Unapproved actions cannot be executed. Approve the action first.')
        );
      }
      return actionApi.executeAction(selectedAction.id);
    },
    onSuccess: (updated) => {
      setConfirmMode(null);
      setLastExecutionResult(updated?.executionResult ?? updated?.raw ?? { status: 'Executed' });
      refreshAll(selectedAction.ticketId);
      recordSessionTrace({
        ticketId: selectedAction.ticketId,
        runType: 'Action Execution',
        toolActions: [selectedAction.toolName],
        status: updated?.status || 'Executed',
        stagesCompleted: ['Human Approval', 'Execution'],
        raw: updated?.raw,
      });
      toast.success(`Action ${selectedAction.id} executed successfully.`);
    },
    onError: (err) => {
      toast.error(`Execution failed: ${err.message}`);
    },
  });

  function openReview(action) {
    setLastExecutionResult(null);
    setSelectedActionId(action.id);
  }

  function closeReview() {
    setSelectedActionId(null);
    setLastExecutionResult(null);
    if (searchParams.has('actionId')) {
      setSearchParams({});
    }
  }

  const isLoading = ticketsQuery.isLoading || (tickets.length > 0 && actionsQuery.isLoading);
  const ticketCtx = ticketDetailQuery.data;

  const isPending = selectedAction ? isActionPendingApproval(selectedAction.status) : false;
  const isApproved = selectedAction ? canExecuteAction(selectedAction.status) : false;
  const displayedExecutionResult =
    selectedAction?.executionResult ?? lastExecutionResult;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Approval Centre</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Human-in-the-loop review queue. Approval and execution are enforced as separate operations.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            ticketsQuery.refetch();
            actionsQuery.refetch();
          }}
          disabled={ticketsQuery.isFetching || actionsQuery.isFetching}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${
              ticketsQuery.isFetching || actionsQuery.isFetching ? 'animate-spin' : ''
            }`}
          />
          Refresh Queue
        </Button>
      </div>

      {ticketsQuery.isError ? (
        <ErrorState
          title="Unable to load actions for approval"
          error={ticketsQuery.error}
          endpoint={`${getApiBaseUrl()}/api/tickets`}
          onRetry={() => ticketsQuery.refetch()}
        />
      ) : null}

      <Tabs value={statusTab} onValueChange={setStatusTab}>
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="pending">
            Pending Review ({counts.pending})
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved ({counts.approved})
          </TabsTrigger>
          <TabsTrigger value="executed">
            Executed ({counts.executed})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({counts.rejected})
          </TabsTrigger>
          <TabsTrigger value="all">
            All ({counts.all})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton rows={6} columns={7} />
          ) : filteredActions.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No actions in this queue"
              description="Action requests submitted from ticket AI triage appear here for human review."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action ID</TableHead>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Tool Name</TableHead>
                  <TableHead>Risk Level</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created Date</TableHead>
                  <TableHead className="text-right">Review</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredActions.map((action) => (
                  <TableRow key={action.id}>
                    <TableCell className="font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {action.id}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      <Link
                        to={`/tickets/${encodeURIComponent(action.ticketId)}`}
                        className="text-blue-700 hover:underline"
                      >
                        {action.ticketId}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-slate-900 whitespace-nowrap">
                      {action.toolName}
                    </TableCell>
                    <TableCell>
                      <RiskTag risk={action.riskLevel} />
                    </TableCell>
                    <TableCell>
                      <ActionStatusTag status={action.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(action.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant={isActionPendingApproval(action.status) ? 'default' : 'outline'}
                        onClick={() => openReview(action)}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Review Drawer */}
      <Sheet open={Boolean(selectedAction)} onOpenChange={(o) => !o && closeReview()}>
        <SheetContent>
          {selectedAction ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2.5 pr-8">
                  <SheetTitle className="truncate">{selectedAction.toolName}</SheetTitle>
                  <ActionStatusTag status={selectedAction.status} />
                </div>
                <SheetDescription>
                  Action {selectedAction.id} · Ticket {selectedAction.ticketId}
                </SheetDescription>
              </SheetHeader>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Action Details & Risk */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                      Action Details
                    </h4>
                    <RiskTag risk={selectedAction.riskLevel} />
                  </div>
                  <div className="rounded-md border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Action ID</span>
                      <span className="font-mono font-medium text-slate-900">{selectedAction.id}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Tool Name</span>
                      <span className="font-medium text-slate-900">{selectedAction.toolName}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Risk Level</span>
                      <span className="font-medium text-slate-900">{selectedAction.riskLevel}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-500">Created At</span>
                      <span className="font-mono text-slate-900 tabular-nums">
                        {formatDateTime(selectedAction.createdAt)}
                      </span>
                    </div>
                    {selectedAction.approvalReason ? (
                      <div className="pt-2 border-t border-slate-200">
                        <span className="text-slate-500 block mb-1">Approval Reason</span>
                        <p className="text-slate-800 leading-relaxed">
                          {selectedAction.approvalReason}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </section>

                {/* Action Payload */}
                <section className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                    Action Payload
                  </h4>
                  <pre className="rounded-md border border-slate-200 bg-slate-900 text-slate-100 p-4 font-mono text-xs overflow-x-auto">
                    {JSON.stringify(selectedAction.payload || {}, null, 2)}
                  </pre>
                </section>

                {/* Ticket & Customer Context */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                      Ticket &amp; Customer Context
                    </h4>
                    <Link
                      to={`/tickets/${encodeURIComponent(selectedAction.ticketId)}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                    >
                      Open Ticket
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {ticketDetailQuery.isLoading ? (
                    <Skeleton className="h-28 w-full" />
                  ) : ticketCtx ? (
                    <div className="rounded-md border border-slate-200 bg-white p-4 space-y-2 text-xs">
                      <div className="font-semibold text-slate-900">{ticketCtx.subject}</div>
                      <div className="text-slate-600">
                        Customer: <span className="font-medium text-slate-900">{ticketCtx.customer.name}</span>{' '}
                        ({ticketCtx.customer.email}) · Tier: {ticketCtx.customer.tier}
                      </div>
                      <div className="text-slate-600">
                        Order: <span className="font-mono">{ticketCtx.order.id}</span> ·{' '}
                        {ticketCtx.order.product} · Payment: {ticketCtx.order.paymentStatus}
                      </div>
                      {ticketCtx.message ? (
                        <div className="pt-2 border-t border-slate-100 text-slate-700 line-clamp-3">
                          {ticketCtx.message}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">
                      Ticket context unavailable.
                    </div>
                  )}
                </section>

                {/* Execution Results (if executed) */}
                {displayedExecutionResult ? (
                  <section className="space-y-2">
                    <h4 className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">
                      Execution Result
                    </h4>
                    <pre className="rounded-md border border-emerald-200 bg-emerald-50 p-4 font-mono text-xs text-emerald-950 overflow-x-auto">
                      {typeof displayedExecutionResult === 'string'
                        ? displayedExecutionResult
                        : JSON.stringify(displayedExecutionResult, null, 2)}
                    </pre>
                  </section>
                ) : null}

                {/* Guardrail Notice when not yet approved */}
                {!isApproved && normalizeActionStatus(selectedAction.status) !== 'Executed' && normalizeActionStatus(selectedAction.status) !== 'Rejected' ? (
                  <div className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex items-center gap-2 text-xs text-slate-600">
                    <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>
                      Execution is disabled until this action is explicitly approved by a human reviewer.
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Separate Operations Footer */}
              <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 flex flex-wrap items-center justify-end gap-2">
                {isPending ? (
                  <>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setReviewNote('');
                        setConfirmMode('reject');
                      }}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </Button>
                    <Button
                      variant="success"
                      onClick={() => {
                        setReviewNote('');
                        setConfirmMode('approve');
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </Button>
                  </>
                ) : null}

                <Button
                  variant="default"
                  disabled={!isApproved || executeMutation.isPending}
                  onClick={() => setConfirmMode('execute')}
                  title={
                    isApproved
                      ? 'Execute approved action'
                      : 'Action must be Approved before execution'
                  }
                >
                  <Play className="h-4 w-4" />
                  {normalizeActionStatus(selectedAction.status) === 'Executed'
                    ? 'Executed'
                    : 'Execute Action'}
                </Button>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Confirmation Dialogs for Approve / Reject / Execute */}
      <ConfirmDialog
        open={confirmMode === 'approve'}
        onOpenChange={(o) => !o && setConfirmMode(null)}
        title="Confirm Action Approval"
        description={`Approve ${selectedAction?.toolName || 'this action'} (${selectedAction?.id || ''}) for ticket ${selectedAction?.ticketId || ''}? Approving unlocks execution as a separate step.`}
        confirmLabel="Approve Action"
        variant="success"
        isPending={approveMutation.isPending}
        onConfirm={() => approveMutation.mutate()}
      >
        <div className="space-y-1.5">
          <label htmlFor="approve-note" className="text-xs font-medium text-slate-700">
            Approval Note (optional)
          </label>
          <Textarea
            id="approve-note"
            rows={3}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Record policy verification note..."
            className="min-h-[72px]"
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmMode === 'reject'}
        onOpenChange={(o) => !o && setConfirmMode(null)}
        title="Confirm Action Rejection"
        description={`Reject ${selectedAction?.toolName || 'this action'} (${selectedAction?.id || ''})? Rejected actions cannot be executed.`}
        confirmLabel="Reject Action"
        variant="destructive"
        isPending={rejectMutation.isPending}
        onConfirm={() => rejectMutation.mutate()}
      >
        <div className="space-y-1.5">
          <label htmlFor="reject-reason" className="text-xs font-medium text-slate-700">
            Rejection Reason (optional)
          </label>
          <Textarea
            id="reject-reason"
            rows={3}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Explain why this action was blocked or denied..."
            className="min-h-[72px]"
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmMode === 'execute'}
        onOpenChange={(o) => !o && setConfirmMode(null)}
        title="Execute Approved Action"
        description={`Execute ${selectedAction?.toolName || ''} on backend for ticket ${selectedAction?.ticketId || ''}? This will perform the live tool operation.`}
        confirmLabel="Execute Now"
        variant="default"
        isPending={executeMutation.isPending}
        onConfirm={() => executeMutation.mutate()}
      />
    </div>
  );
}
