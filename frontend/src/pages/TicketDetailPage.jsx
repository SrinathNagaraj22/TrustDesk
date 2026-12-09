import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Bot,
  CheckCircle2,
  Copy,
  FileText,
  Mail,
  Package,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { ticketApi } from '@/src/api/ticketApi';
import { aiApi } from '@/src/api/aiApi';
import { actionApi } from '@/src/api/actionApi';
import { knowledgeApi } from '@/src/api/knowledgeApi';
import { getApiBaseUrl } from '@/src/api/client';
import { recordSessionTrace } from '@/src/lib/sessionTraces';
import { formatDate, formatDateTime } from '@/src/lib/utils';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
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
  ActionStatusTag,
  PriorityText,
  RiskTag,
  TicketStatusText,
} from '@/src/components/ui/status-badge';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
} from '@/src/components/ui/state-views';

function ContextRow({ label, value, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 border-b border-slate-100 last:border-b-0">
      <span className="text-xs text-slate-500 shrink-0">{label}</span>
      <span
        className={`text-xs text-right text-slate-900 break-words ${
          mono ? 'font-mono tabular-nums' : 'font-medium'
        }`}
      >
        {value ?? '—'}
      </span>
    </div>
  );
}

export default function TicketDetailPage() {
  const { ticketId } = useParams();
  const queryClient = useQueryClient();

  const [triageResult, setTriageResult] = useState(null);
  const [draftResult, setDraftResult] = useState(null);
  const [draftText, setDraftText] = useState('');
  const [policySheetOpen, setPolicySheetOpen] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState(null);
  const [pendingActionRequest, setPendingActionRequest] = useState(null);
  const [stationaryBusinessDays, setStationaryBusinessDays] = useState('5');

  const ticketQuery = useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: () => ticketApi.getTicketById(ticketId),
    enabled: Boolean(ticketId),
    retry: 1,
  });

  const actionsQuery = useQuery({
    queryKey: ['ticket-actions', ticketId],
    queryFn: () => actionApi.getTicketActions(ticketId),
    enabled: Boolean(ticketId),
    retry: 1,
  });

  const policyQuery = useQuery({
    queryKey: ['knowledge-citation', selectedCitation?.title || selectedCitation?.documentId],
    queryFn: () =>
      knowledgeApi.searchKnowledge(selectedCitation?.title || selectedCitation?.documentId || ''),
    enabled: policySheetOpen && Boolean(selectedCitation),
  });

  const ticket = ticketQuery.data;

  useEffect(() => {
    if (ticket?.triage && !triageResult) {
      setTriageResult(ticket.triage);
    }
  }, [ticket, triageResult]);

  const triageMutation = useMutation({
    mutationFn: () => aiApi.triageTicket(ticketId),
    onSuccess: (data) => {
      setTriageResult(data);
      queryClient.invalidateQueries({ queryKey: ['ticket', ticketId] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      recordSessionTrace({
        runId: data.runId,
        ticketId,
        runType: 'AI Triage',
        retrievedDocumentIds: data.retrievedDocumentIds,
        toolActions: (data.recommendedActions || []).map((a) => a.toolName),
        guardrailResults: data.guardrailResults,
        status: 'Completed',
        stagesCompleted: [
          'Ticket Received',
          'Context Loaded',
          'Knowledge Retrieved',
          'Input Guardrails',
          'AI Triage',
          'Action Recommendation',
        ],
        raw: data.raw,
      });
      toast.success('AI triage completed');
    },
    onError: (err) => {
      toast.error(`AI triage failed: ${err.message}`);
    },
  });

const draftMutation = useMutation({
  mutationFn: () =>
    aiApi.generateDraftStream(ticketId, (partialText) => {
      setDraftText(partialText);
    }),

  onMutate: () => {
    setDraftText('');
    setDraftResult(null);
  },

  onSuccess: (finalText) => {
    setDraftText(finalText);

    recordSessionTrace({
      ticketId,
      runType: 'Draft Generation',
      toolActions: [],
      status: 'Completed',
      stagesCompleted: [
        'Ticket Received',
        'Context Loaded',
        'Knowledge Retrieved',
        'Input Guardrails',
        'Draft Generation',
      ],
    });

    queryClient.invalidateQueries({
      queryKey: ['ticket', ticketId],
    });

    toast.success('Streaming draft generated successfully');
  },

  onError: (err) => {
    toast.error(`Draft generation failed: ${err.message}`);
  },
});

  const createActionMutation = useMutation({
    mutationFn: (actionReq) =>
      actionApi.createAction(ticketId, {
        toolName: actionReq.toolName,
        riskLevel: actionReq.riskLevel || undefined,
        reason: actionReq.reason || undefined,
        payload: actionReq.payload || {},
      }),
    onSuccess: (created) => {
      setPendingActionRequest(null);
      queryClient.invalidateQueries({ queryKey: ['ticket-actions', ticketId] });
      queryClient.invalidateQueries({ queryKey: ['all-actions'] });
      recordSessionTrace({
        ticketId,
        runType: 'Action Requested',
        toolActions: [created?.toolName || 'Action'],
        status: created?.status || 'Requested',
        stagesCompleted: ['Action Recommendation', 'Human Approval'],
        raw: created?.raw,
      });
      toast.success('Action request submitted for human approval');
    },
    onError: (err) => {
      toast.error(`Failed to request action: ${err.message}`);
    },
  });

  function handleCopyDraft() {
    if (!draftText.trim()) return;
    navigator.clipboard?.writeText(draftText);
    toast.success('Draft copied to clipboard');
  }

  function openPolicyViewer(citation) {
    setSelectedCitation(citation);
    setPolicySheetOpen(true);
  }

  const activeTriage = triageResult || ticket?.triage;
  const ticketActions = actionsQuery.data || [];

  if (ticketQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="lg:col-span-3 h-[540px]" />
          <Skeleton className="lg:col-span-4 h-[540px]" />
          <Skeleton className="lg:col-span-5 h-[540px]" />
        </div>
      </div>
    );
  }

  if (ticketQuery.isError || !ticket) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" asChild>
          <Link to="/tickets">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Tickets
          </Link>
        </Button>
        <ErrorState
          title={`Unable to load ticket ${ticketId}`}
          error={ticketQuery.error}
          endpoint={`${getApiBaseUrl()}/api/tickets/${ticketId}`}
          onRetry={() => ticketQuery.refetch()}
        />
      </div>
    );
  }

  const verificationLabel =
    ticket.customer.verified === true
      ? 'Verified'
      : ticket.customer.verified === false
        ? 'Unverified'
        : ticket.customer.verified || '—';

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="outline" size="sm" asChild>
            <Link to="/tickets">
              <ArrowLeft className="h-3.5 w-3.5" />
              Tickets
            </Link>
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-blue-700">{ticket.id}</span>
              <span aria-hidden="true">·</span>
              <TicketStatusText status={ticket.status} />
              <span aria-hidden="true">·</span>
              <PriorityText priority={ticket.priority} />
            </div>
            <h1 className="text-lg font-bold text-slate-900 truncate">{ticket.subject}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => triageMutation.mutate()}
            disabled={triageMutation.isPending}
          >
            <Bot className="h-3.5 w-3.5" />
            {triageMutation.isPending ? 'Running Triage...' : 'Run AI Triage'}
          </Button>
          <Button
            size="sm"
            onClick={() => draftMutation.mutate()}
            disabled={draftMutation.isPending}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {draftMutation.isPending ? 'Generating...' : 'Generate Draft'}
          </Button>
        </div>
      </div>

      {/* Three-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL – CUSTOMER AND ORDER CONTEXT */}
        <div className="lg:col-span-3 space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-slate-500" />
                <CardTitle>Customer Context</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <ContextRow label="Customer Name" value={ticket.customer.name} />
              <ContextRow label="Email" value={ticket.customer.email} />
              <ContextRow label="Tier" value={ticket.customer.tier} />
              <ContextRow label="Country" value={ticket.customer.country} />
              <ContextRow label="Verification" value={verificationLabel} />
              <div className="pt-2.5">
                <div className="text-xs text-slate-500 mb-1">Customer Tags</div>
                {ticket.customer.tags.length > 0 ? (
                  <div className="text-xs font-medium text-slate-800">
                    {ticket.customer.tags.join(' · ')}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">None</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-slate-500" />
                <CardTitle>Order Context</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <ContextRow label="Order ID" value={ticket.order.id} mono />
              <ContextRow label="Product" value={ticket.order.product} />
              <ContextRow label="Order Status" value={ticket.order.status} />
              <ContextRow
                label="Delivery Date"
                value={formatDate(ticket.order.deliveryDate)}
                mono
              />
              <ContextRow
                label="Return Eligibility"
                value={formatDate(ticket.order.returnEligibilityDate)}
                mono
              />
              <ContextRow label="Payment Status" value={ticket.order.paymentStatus} />
            </CardContent>
          </Card>
        </div>

        {/* CENTRE PANEL – TICKET */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-500" />
                  <CardTitle>Ticket Message</CardTitle>
                </div>
                <TicketStatusText status={ticket.status} />
              </div>
              <CardDescription>
                Channel: {ticket.channel} · Created {formatDateTime(ticket.createdAt)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="text-xs font-medium text-slate-500">Subject</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{ticket.subject}</div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-medium text-slate-500 mb-2">Customer Message</div>
                <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3.5 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {ticket.message || 'No customer message body provided.'}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Channel</span>
                  <span className="font-medium text-slate-900">{ticket.channel}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Created Date</span>
                  <span className="font-mono text-slate-900 tabular-nums">
                    {formatDateTime(ticket.createdAt)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Ticket Actions History */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Ticket Actions</CardTitle>
                <CardDescription>Approval-gated operations linked to this ticket</CardDescription>
              </div>
              <Link
                to="/approvals"
                className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
              >
                Approval Centre
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {actionsQuery.isLoading ? (
                <div className="p-4 space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : ticketActions.length === 0 ? (
                <EmptyState
                  icon={Zap}
                  title="No actions requested"
                  description="Run AI Triage to see recommended actions or request a tool action."
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {ticketActions.map((act) => (
                    <li key={act.id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {act.toolName}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                          <span>{act.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{act.riskLevel}</span>
                        </div>
                      </div>
                      <ActionStatusTag status={act.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT PANEL – AI ASSISTANT */}
        <div className="lg:col-span-5 space-y-5">
          {/* AI Triage Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>AI Triage</CardTitle>
                <CardDescription>Classification, escalation check, and action recommendations</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triageMutation.mutate()}
                disabled={triageMutation.isPending}
              >
                {triageMutation.isPending ? 'Triaging...' : activeTriage ? 'Re-run Triage' : 'Run AI Triage'}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {!activeTriage ? (
                <EmptyState
                  icon={Bot}
                  title="No AI triage output yet"
                  description="Click Run AI Triage to classify this ticket using backend policy and customer context."
                  actionLabel="Run AI Triage"
                  onAction={() => triageMutation.mutate()}
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-md border border-slate-200 bg-slate-50/70 p-3">
                    <div>
                      <div className="text-[11px] text-slate-500">Category</div>
                      <div className="mt-0.5 text-xs font-semibold text-slate-900">
                        {activeTriage.category}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Priority</div>
                      <div className="mt-0.5">
                        <PriorityText priority={activeTriage.priority} />
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Sentiment</div>
                      <div className="mt-0.5 text-xs font-medium text-slate-900 capitalize">
                        {activeTriage.sentiment}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Escalation</div>
                      <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold">
                        {activeTriage.escalated ? (
                          <span className="inline-flex items-center gap-1 text-red-700">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Required
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Not Needed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {activeTriage.escalationReason ? (
                    <div className="rounded-md border border-red-200 bg-red-50/70 px-3 py-2 text-xs text-red-800">
                      <span className="font-semibold">Escalation reason: </span>
                      {activeTriage.escalationReason}
                    </div>
                  ) : null}

                  {activeTriage.summary ? (
                    <div className="text-xs text-slate-700 leading-relaxed">
                      {activeTriage.summary}
                    </div>
                  ) : null}

                  <div>
                    <div className="text-xs font-semibold text-slate-900 mb-2">
                      Recommended Actions
                    </div>
                    {activeTriage.recommendedActions.length === 0 ? (
                      <div className="text-xs text-slate-500">
                        No operational tool actions recommended by triage.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {activeTriage.recommendedActions.map((rec, idx) => (
                          <div
                            key={`${rec.toolName}-${idx}`}
                            className="rounded-md border border-slate-200 bg-white p-3 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-900">
                                  {rec.toolName}
                                </span>
                                {rec.riskLevel ? <RiskTag risk={rec.riskLevel} /> : null}
                              </div>
                              {rec.reason ? (
                                <p className="mt-1 text-xs text-slate-600">{rec.reason}</p>
                              ) : null}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setPendingActionRequest(rec);
                                setStationaryBusinessDays(
                                  String(rec.payload?.stationaryBusinessDays ?? 5)
                                );
                              }}
                            >
                              <Send className="h-3 w-3" />
                              Request
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Draft Generation & Citations Card */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Policy-Grounded Response Draft</CardTitle>
                <CardDescription>Editable agent reply with verifiable policy citations</CardDescription>
              </div>
              <Button
                size="sm"
                onClick={() => draftMutation.mutate()}
                disabled={draftMutation.isPending}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {draftMutation.isPending ? 'Generating...' : 'Generate Draft'}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="draft-editor" className="text-xs font-medium text-slate-700">
                    Customer Response
                  </label>
                  {draftText ? (
                    <button
                      type="button"
                      onClick={handleCopyDraft}
                      className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  ) : null}
                </div>
                <Textarea
                  id="draft-editor"
                  rows={8}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Click Generate Draft to retrieve policy knowledge and compose a grounded customer response..."
                />
              </div>

              {/* Citations returned strictly by backend */}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 mb-2">
                  <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                  <span>Policy Citations</span>
                </div>

                {!draftResult ? (
                  <p className="text-xs text-slate-500">
                    Citations returned by the backend will be listed here after generating a draft.
                  </p>
                ) : draftResult.citations.length === 0 ? (
                  <div className="rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-800 flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>No policy citations were returned by the backend for this draft.</span>
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {draftResult.citations.map((cit, idx) => (
                      <li
                        key={`${cit.documentId}-${idx}`}
                        className="rounded-md border border-slate-200 bg-slate-50/60 px-3 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {cit.title}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                            Document ID: {cit.documentId || '—'}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openPolicyViewer(cit)}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          View policy
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialog for Requesting Sensitive Action */}
      <ConfirmDialog
        open={Boolean(pendingActionRequest)}
        onOpenChange={(open) => {
          if (!open) setPendingActionRequest(null);
        }}
        title="Request Action for Human Approval"
        description={`Submit "${pendingActionRequest?.toolName || ''}" for ticket ${ticket.id}? The action will enter the Approval Centre queue and cannot execute until approved.`}
        confirmLabel="Submit Action Request"
        isPending={createActionMutation.isPending}
        onConfirm={() => {
          if (!pendingActionRequest) return;

          if (pendingActionRequest.toolName === 'open_carrier_investigation') {
            const days = Number(stationaryBusinessDays);

            if (!Number.isInteger(days) || days < 5) {
              toast.error('Tracking movement duration must be at least 5 business days');
              return;
            }

            createActionMutation.mutate({
              ...pendingActionRequest,
              payload: {
                ...(pendingActionRequest.payload || {}),
                stationaryBusinessDays: days,
              },
            });
            return;
          }

          createActionMutation.mutate(pendingActionRequest);
        }}
      >
        {pendingActionRequest ? (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Tool Name</span>
              <span className="font-semibold text-slate-900">{pendingActionRequest.toolName}</span>
            </div>

            {pendingActionRequest.riskLevel ? (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Risk Level</span>
                <RiskTag risk={pendingActionRequest.riskLevel} />
              </div>
            ) : null}

            {pendingActionRequest.toolName === 'open_carrier_investigation' ? (
              <div className="space-y-2">
                <label
                  htmlFor="stationaryBusinessDays"
                  className="block font-medium text-slate-700"
                >
                  Tracking movement duration (business days)
                </label>
                <input
                  id="stationaryBusinessDays"
                  type="number"
                  min="5"
                  step="1"
                  value={stationaryBusinessDays}
                  onChange={(event) => setStationaryBusinessDays(event.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  placeholder="Enter at least 5 business days"
                />
                <p className="text-slate-500">
                  Enter the number of business days without tracking movement. The minimum is 5.
                </p>
              </div>
            ) : null}

            {pendingActionRequest.payload &&
            Object.keys(pendingActionRequest.payload).length > 0 ? (
              <div>
                <div className="text-slate-500 mb-1">Existing Payload</div>
                <pre className="rounded border border-slate-200 bg-white p-2 font-mono text-[11px] text-slate-800 overflow-x-auto">
                  {JSON.stringify(pendingActionRequest.payload, null, 2)}
                </pre>
              </div>
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>

      {/* Policy Viewer Sheet */}
      <Sheet open={policySheetOpen} onOpenChange={setPolicySheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{selectedCitation?.title || 'Policy Document'}</SheetTitle>
            <SheetDescription>
              Document ID: {selectedCitation?.documentId || '—'}
              {selectedCitation?.version ? ` · Version ${selectedCitation.version}` : ''}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {selectedCitation?.excerpt ? (
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1.5">
                  Cited Excerpt
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {selectedCitation.excerpt}
                </div>
              </div>
            ) : null}

            <div className="border-t border-slate-100 pt-4">
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Knowledge Base Lookup
              </div>
              {policyQuery.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : policyQuery.isError ? (
                <ErrorState
                  title="Could not fetch full policy document"
                  error={policyQuery.error}
                  onRetry={() => policyQuery.refetch()}
                />
              ) : (policyQuery.data || []).length === 0 ? (
                <p className="text-xs text-slate-500">
                  No additional document body returned from knowledge search.
                </p>
              ) : (
                <div className="space-y-3">
                  {policyQuery.data.map((doc, idx) => (
                    <div
                      key={`${doc.id}-${idx}`}
                      className="rounded-md border border-slate-200 bg-white p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{doc.title}</span>
                        <span className="font-mono text-xs text-slate-500">{doc.id}</span>
                      </div>
                      {doc.sourcePath ? (
                        <div className="font-mono text-[11px] text-slate-500">
                          Source: {doc.sourcePath}
                          {doc.version ? ` · v${doc.version}` : ''}
                        </div>
                      ) : null}
                      <div className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {doc.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
