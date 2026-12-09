import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckSquare,
  Clock,
  RefreshCw,
  ShieldCheck,
  Ticket as TicketIcon,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { ticketApi } from '@/src/api/ticketApi';
import { actionApi } from '@/src/api/actionApi';
import { apiClient, getApiBaseUrl } from '@/src/api/client';
import {
  isActionPendingApproval,
  normalizeActionStatus,
} from '@/src/api/normalizers';

import { formatDateTime } from '@/src/lib/utils';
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

import {
  PriorityText,
  RiskTag,
  TicketStatusText,
} from '@/src/components/ui/status-badge';

import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from '@/src/components/ui/state-views';

const PRIORITY_COLORS = {
  Urgent: '#DC2626',
  Critical: '#DC2626',
  High: '#EA580C',
  Medium: '#D97706',
  Normal: '#2563EB',
  Low: '#64748B',
};

export default function DashboardPage() {
  const navigate = useNavigate();

  // --------------------------------------------------
  // TICKETS
  // --------------------------------------------------

  const ticketsQuery = useQuery({
    queryKey: ['tickets'],
    queryFn: ticketApi.getTickets,
    retry: 1,
  });

  const tickets = ticketsQuery.data || [];

  // --------------------------------------------------
  // ACTIONS
  // --------------------------------------------------

  const actionsQuery = useQuery({
    queryKey: ['all-actions', tickets.map((t) => t.id).join(',')],
    queryFn: () => actionApi.getAllActionsFromTickets(tickets),
    enabled: tickets.length > 0,
    retry: 1,
  });

  const actions = actionsQuery.data || [];

  // --------------------------------------------------
  // AI AUDIT TRACES
  // --------------------------------------------------

  const tracesQuery = useQuery({
    queryKey: ['traces'],
    queryFn: async () => {
      const response = await apiClient.get('/api/traces');

      // Backend currently returns a JSON array.
      // Also support common wrapped response formats.
      const data = response.data;

      if (Array.isArray(data)) {
        return data;
      }

      if (Array.isArray(data?.traces)) {
        return data.traces;
      }

      if (Array.isArray(data?.items)) {
        return data.items;
      }

      if (Array.isArray(data?.data)) {
        return data.data;
      }

      return [];
    },
    refetchInterval: 15000,
    retry: 1,
  });

  const traces = tracesQuery.data || [];

  // --------------------------------------------------
  // SUCCESSFUL AI TRIAGE COUNT
  // --------------------------------------------------

  const successfulTriageTicketIds = useMemo(() => {
    return new Set(
      traces
        .filter((trace) => {
          return (
            String(trace.runType || '').toUpperCase() === 'TRIAGE' &&
            String(trace.status || '').toUpperCase() === 'SUCCESS' &&
            Boolean(trace.ticketId)
          );
        })
        .map((trace) => trace.ticketId)
    );
  }, [traces]);

  // --------------------------------------------------
  // DASHBOARD METRICS
  // --------------------------------------------------

  const metrics = useMemo(() => {
    const totalTickets = tickets.length;

    const openTickets = tickets.filter((ticket) => {
      const status = String(ticket.status || '').toLowerCase();

      return status !== 'closed' && status !== 'resolved';
    }).length;

    const aiProcessed = successfulTriageTicketIds.size;

    const escalatedTickets = tickets.filter((ticket) => {
      return (
        ticket.escalated ||
        String(ticket.status || '').toLowerCase() === 'escalated'
      );
    }).length;

    const pendingApprovals = actions.filter((action) =>
      isActionPendingApproval(action.status)
    ).length;

    const executedActions = actions.filter(
      (action) => normalizeActionStatus(action.status) === 'Executed'
    ).length;

    const approvedAwaitingExecution = actions.filter(
      (action) => normalizeActionStatus(action.status) === 'Approved'
    ).length;

    return {
      totalTickets,
      openTickets,
      aiProcessed,
      pendingApprovals,
      escalatedTickets,
      executedActions,
      approvedAwaitingExecution,
    };
  }, [tickets, actions, successfulTriageTicketIds]);

  // --------------------------------------------------
  // PRIORITY DISTRIBUTION
  // --------------------------------------------------

  const priorityData = useMemo(() => {
    const counts = new Map();

    for (const ticket of tickets) {
      const key =
        ticket.priority && ticket.priority !== '—'
          ? String(ticket.priority)
          : 'Unassigned';

      counts.set(key, (counts.get(key) || 0) + 1);
    }

    return Array.from(counts.entries()).map(([name, count]) => ({
      name,
      count,
    }));
  }, [tickets]);

  // --------------------------------------------------
  // CATEGORY BREAKDOWN
  // --------------------------------------------------

  const categoryBreakdown = useMemo(() => {
    const counts = new Map();

    for (const ticket of tickets) {
      const key =
        ticket.category && ticket.category !== '—'
          ? String(ticket.category)
          : 'Uncategorized';

      counts.set(key, (counts.get(key) || 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [tickets]);

  // --------------------------------------------------
  // RECENT TICKETS
  // --------------------------------------------------

  const recentTickets = useMemo(() => {
    return [...tickets]
      .sort((a, b) => {
        const dateA = a.createdAt
          ? new Date(a.createdAt).getTime()
          : 0;

        const dateB = b.createdAt
          ? new Date(b.createdAt).getTime()
          : 0;

        return dateB - dateA;
      })
      .slice(0, 6);
  }, [tickets]);

  // --------------------------------------------------
  // PENDING APPROVALS
  // --------------------------------------------------

  const pendingApprovalsList = useMemo(() => {
    return actions
      .filter((action) => isActionPendingApproval(action.status))
      .slice(0, 5);
  }, [actions]);

  // --------------------------------------------------
  // RECENT ACTIVITY
  // --------------------------------------------------

  const recentActivity = useMemo(() => {
    const events = [];

    for (const action of actions) {
      if (action.executedAt) {
        events.push({
          id: `exec-${action.id}`,
          title: `${action.toolName} executed`,
          detail: `Ticket ${action.ticketId} · Action ${action.id}`,
          timestamp: action.executedAt,
          tone: 'text-emerald-700',
        });
      } else if (action.approvedAt) {
        events.push({
          id: `app-${action.id}`,
          title: `${action.toolName} approved`,
          detail: `Ticket ${action.ticketId} · Awaiting execution`,
          timestamp: action.approvedAt,
          tone: 'text-blue-700',
        });
      } else if (action.rejectedAt) {
        events.push({
          id: `rej-${action.id}`,
          title: `${action.toolName} rejected`,
          detail: `Ticket ${action.ticketId}`,
          timestamp: action.rejectedAt,
          tone: 'text-red-700',
        });
      } else if (action.createdAt) {
        events.push({
          id: `req-${action.id}`,
          title: `${action.toolName} requested`,
          detail: `Ticket ${action.ticketId} · ${action.riskLevel} risk`,
          timestamp: action.createdAt,
          tone: 'text-amber-700',
        });
      }
    }

    for (const ticket of tickets) {
      if (ticket.createdAt) {
        events.push({
          id: `tkt-${ticket.id}`,
          title: `Ticket ${ticket.id} received`,
          detail: `${ticket.customer.name} · ${ticket.subject}`,
          timestamp: ticket.createdAt,
          tone: 'text-slate-700',
        });
      }
    }

    return events
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() -
          new Date(a.timestamp).getTime()
      )
      .slice(0, 8);
  }, [actions, tickets]);

  // --------------------------------------------------
  // REFRESH ALL DASHBOARD DATA
  // --------------------------------------------------

  const isRefreshing =
    ticketsQuery.isFetching ||
    actionsQuery.isFetching ||
    tracesQuery.isFetching;

  async function handleRefresh() {
    await Promise.all([
      ticketsQuery.refetch(),
      tracesQuery.refetch(),
    ]);

    // Ticket refresh may change the ticket list.
    // React Query will automatically refresh actions
    // when the action query key changes.

    if (tickets.length > 0) {
      await actionsQuery.refetch();
    }
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Support Operations Dashboard
          </h1>

          <p className="mt-0.5 text-sm text-slate-500">
            Policy-grounded AI triage, human-controlled action approvals,
            and ticket queue overview.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                isRefreshing ? 'animate-spin' : ''
              }`}
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh'}
          </Button>

          <Button size="sm" asChild>
            <Link to="/tickets">
              View All Tickets
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* ERROR STATE */}

      {ticketsQuery.isError && (
        <ErrorState
          title="Unable to connect to TrustDesk backend"
          error={ticketsQuery.error}
          endpoint={`${getApiBaseUrl()}/api/tickets`}
          onRetry={handleRefresh}
        />
      )}

      {/* KPI CARDS */}

      {ticketsQuery.isLoading ? (
        <CardGridSkeleton count={5} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Total Tickets
                </span>
                <TicketIcon className="h-4 w-4 text-slate-400" />
              </div>

              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.totalTickets}
              </div>

              <div className="mt-1 text-xs text-slate-500">
                Loaded from backend queue
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Open Tickets
                </span>
                <Clock className="h-4 w-4 text-blue-600" />
              </div>

              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.openTickets}
              </div>

              <div className="mt-1 text-xs text-slate-500">
                Active support requests
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  AI Processed
                </span>
                <Bot className="h-4 w-4 text-emerald-600" />
              </div>

              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {tracesQuery.isLoading ? '—' : metrics.aiProcessed}
              </div>

              <div className="mt-1 text-xs text-slate-500">
                {metrics.totalTickets > 0
                  ? `${Math.round(
                      (metrics.aiProcessed / metrics.totalTickets) * 100
                    )}% of queue triaged`
                  : 'No tickets loaded'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Pending Approvals
                </span>
                <CheckSquare className="h-4 w-4 text-amber-600" />
              </div>

              <div className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {actionsQuery.isLoading ? '—' : metrics.pendingApprovals}
              </div>

              <div className="mt-1 text-xs text-slate-500">
                Awaiting human review
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  Escalated Tickets
                </span>
                <AlertTriangle className="h-4 w-4 text-red-600" />
              </div>

              <div className="mt-2 font-mono text-2xl font-bold text-red-700 tabular-nums">
                {metrics.escalatedTickets}
              </div>

              <div className="mt-1 text-xs text-slate-500">
                Flagged for specialist review
              </div>
            </CardContent>
          </Card>

        </div>
      )}

      {/* CHARTS AND OPERATIONS SUMMARY */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* PRIORITY DISTRIBUTION */}

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Priority Distribution</CardTitle>
            <CardDescription>
              Live ticket counts grouped by priority level
            </CardDescription>
          </CardHeader>

          <CardContent>
            {ticketsQuery.isLoading ? (
              <TableSkeleton rows={4} columns={3} />
            ) : priorityData.length === 0 ? (
              <EmptyState
                title="No priority data yet"
                description="Priority distribution will render once tickets are returned from GET /api/tickets."
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={priorityData}
                    margin={{
                      top: 8,
                      right: 12,
                      left: -16,
                      bottom: 0,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#E2E8F0"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: '#475569' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />

                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />

                    <Bar
                      dataKey="count"
                      name="Tickets"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={44}
                    >
                      {priorityData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={PRIORITY_COLORS[entry.name] || '#2563EB'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* CATEGORY BREAKDOWN */}

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Ticket Overview</CardTitle>
            <CardDescription>
              Category breakdown across active tickets
            </CardDescription>
          </CardHeader>

          <CardContent>
            {ticketsQuery.isLoading ? (
              <TableSkeleton rows={4} columns={2} />
            ) : categoryBreakdown.length === 0 ? (
              <EmptyState
                title="No categories available"
                description="Categories populate automatically from ticket triage metadata."
              />
            ) : (
              <div className="space-y-3">
                {categoryBreakdown.map((item) => {
                  const percentage =
                    tickets.length > 0
                      ? Math.round(
                          (item.count / tickets.length) * 100
                        )
                      : 0;

                  return (
                    <div key={item.name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 truncate">
                          {item.name}
                        </span>

                        <span className="font-mono text-slate-600 tabular-nums">
                          {item.count} ({percentage}%)
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI OPERATIONS SUMMARY */}

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>AI Operations Summary</CardTitle>
            <CardDescription>
              Guardrail &amp; approval control posture
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-xs text-slate-600">
                Triaged Tickets
              </span>

              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {tracesQuery.isLoading
                  ? '—'
                  : `${metrics.aiProcessed} / ${metrics.totalTickets}`}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-xs text-slate-600">
                Pending Approval
              </span>

              <span className="font-mono text-sm font-semibold text-amber-700 tabular-nums">
                {metrics.pendingApprovals}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-xs text-slate-600">
                Approved (Ready)
              </span>

              <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                {metrics.approvedAwaitingExecution}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100">
              <span className="text-xs text-slate-600">
                Executed Actions
              </span>

              <span className="font-mono text-sm font-semibold text-emerald-700 tabular-nums">
                {metrics.executedActions}
              </span>
            </div>

            <div className="pt-1 flex items-center gap-2 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />

              <span>
                Unapproved action execution blocked in UI &amp; API.
              </span>
            </div>
          </CardContent>
        </Card>

      </div>

      {/* RECENT TICKETS AND ACTIVITY */}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* RECENT TICKETS */}

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Tickets</CardTitle>
              <CardDescription>
                Click any ticket to inspect context and run AI triage
              </CardDescription>
            </div>

            <Link
              to="/tickets"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              View all
            </Link>
          </CardHeader>

          <CardContent className="p-0">
            {ticketsQuery.isLoading ? (
              <TableSkeleton rows={5} columns={5} />
            ) : recentTickets.length === 0 ? (
              <EmptyState
                title="No tickets found"
                description="Tickets returned by GET /api/tickets will appear here."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ticket ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {recentTickets.map((ticket) => (
                    <TableRow
                      key={ticket.id}
                      onClick={() =>
                        navigate(
                          `/tickets/${encodeURIComponent(ticket.id)}`
                        )
                      }
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono text-xs font-medium text-blue-700 whitespace-nowrap">
                        {ticket.id}
                      </TableCell>

                      <TableCell className="text-xs font-medium text-slate-900 whitespace-nowrap">
                        {ticket.customer.name}
                      </TableCell>

                      <TableCell className="text-xs text-slate-700 max-w-[240px] truncate">
                        {ticket.subject}
                      </TableCell>

                      <TableCell>
                        <PriorityText priority={ticket.priority} />
                      </TableCell>

                      <TableCell>
                        <TicketStatusText status={ticket.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* PENDING APPROVALS AND RECENT ACTIVITY */}

        <div className="lg:col-span-5 space-y-6">

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Pending Approvals</CardTitle>
                <CardDescription>
                  Sensitive tool requests awaiting sign-off
                </CardDescription>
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
                <TableSkeleton rows={3} columns={3} />
              ) : pendingApprovalsList.length === 0 ? (
                <EmptyState
                  icon={CheckSquare}
                  title="No pending approvals"
                  description="Action requests requiring human approval will appear here."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingApprovalsList.map((action) => (
                    <div
                      key={action.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {action.toolName}
                          </span>

                          <RiskTag risk={action.riskLevel} />
                        </div>

                        <div className="mt-0.5 text-[11px] text-slate-500 font-mono">
                          Action {action.id} · Ticket {action.ticketId}
                        </div>
                      </div>

                      <Button size="sm" variant="outline" asChild>
                        <Link
                          to={`/approvals?actionId=${encodeURIComponent(action.id)}`}
                        >
                          Review
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* RECENT ACTIVITY */}

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest ticket and action events from backend
              </CardDescription>
            </CardHeader>

            <CardContent className="p-0">
              {recentActivity.length === 0 ? (
                <EmptyState
                  title="No activity recorded"
                  description="Ticket and action timestamps will populate this timeline."
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recentActivity.map((event) => (
                    <li
                      key={event.id}
                      className="px-5 py-2.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className={`text-xs font-medium ${event.tone}`}>
                          {event.title}
                        </div>

                        <div className="text-[11px] text-slate-500 truncate">
                          {event.detail}
                        </div>
                      </div>

                      <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                        {formatDateTime(event.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
