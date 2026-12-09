import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Search, Zap } from 'lucide-react';
import { ticketApi } from '@/src/api/ticketApi';
import { actionApi } from '@/src/api/actionApi';
import { getApiBaseUrl } from '@/src/api/client';
import { normalizeActionStatus } from '@/src/api/normalizers';
import { formatDateTime } from '@/src/lib/utils';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/src/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { ActionStatusTag, RiskTag } from '@/src/components/ui/status-badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/src/components/ui/state-views';

export default function ActionsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [inspectedAction, setInspectedAction] = useState(null);

  const ticketsQuery = useQuery({
    queryKey: ['tickets'],
    queryFn: ticketApi.getTickets,
    retry: 1,
  });

  const tickets = ticketsQuery.data || [];

  const actionsQuery = useQuery({
  queryKey: ['all-actions'],
  queryFn: actionApi.getAllActions,
  enabled: !ticketsQuery.isLoading && !ticketsQuery.isError,
});

  const actions = actionsQuery.data || [];

  const filteredActions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return actions.filter((a) => {
      if (statusFilter !== 'all' && normalizeActionStatus(a.status) !== statusFilter) {
        return false;
      }
      if (riskFilter !== 'all' && String(a.riskLevel).toLowerCase() !== riskFilter) {
        return false;
      }
      if (q) {
        const hay = [a.id, a.ticketId, a.toolName, a.status, a.riskLevel]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [actions, search, statusFilter, riskFilter]);

  const isLoading = ticketsQuery.isLoading || (tickets.length > 0 && actionsQuery.isLoading);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Actions</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Audit log of tool actions across all tickets, approval requirements, and execution timestamps.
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
          Refresh
        </Button>
      </div>

      {ticketsQuery.isError ? (
        <ErrorState
          title="Unable to load actions"
          error={ticketsQuery.error}
          endpoint={`${getApiBaseUrl()}/api/tickets`}
          onRetry={() => ticketsQuery.refetch()}
        />
      ) : null}

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="relative sm:col-span-6">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Action ID, Ticket ID, or Tool Name..."
                className="pl-9"
              />
            </div>

            <div className="sm:col-span-3">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger aria-label="Filter by status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Requested">Requested</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Approved">Approved</SelectItem>
                  <SelectItem value="Rejected">Rejected</SelectItem>
                  <SelectItem value="Executed">Executed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-3">
              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger aria-label="Filter by risk">
                  <SelectValue placeholder="Risk Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risk Levels</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableSkeleton rows={7} columns={8} />
          ) : filteredActions.length === 0 ? (
            <EmptyState
              icon={Zap}
              title="No actions found"
              description="Tool actions created via ticket workflows will appear here."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action ID</TableHead>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Tool Name</TableHead>
                  <TableHead>Risk</TableHead>
                  <TableHead>Approval Requirement</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created Timestamp</TableHead>
                  <TableHead>Executed Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredActions.map((act) => (
                  <TableRow
                    key={act.id}
                    onClick={() => setInspectedAction(act)}
                    className="cursor-pointer"
                  >
                    <TableCell className="font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {act.id}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      <Link
                        to={`/tickets/${encodeURIComponent(act.ticketId)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-blue-700 hover:underline"
                      >
                        {act.ticketId}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-slate-900 whitespace-nowrap">
                      {act.toolName}
                    </TableCell>
                    <TableCell>
                      <RiskTag risk={act.riskLevel} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                      {act.requiresApproval ? 'Human Approval Required' : 'Auto-Authorized'}
                    </TableCell>
                    <TableCell>
                      <ActionStatusTag status={act.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(act.createdAt)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(act.executedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={Boolean(inspectedAction)} onOpenChange={(o) => !o && setInspectedAction(null)}>
        <SheetContent>
          {inspectedAction ? (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2 pr-8">
                  <SheetTitle>{inspectedAction.toolName}</SheetTitle>
                  <ActionStatusTag status={inspectedAction.status} />
                </div>
                <SheetDescription>
                  Action {inspectedAction.id} · Ticket {inspectedAction.ticketId}
                </SheetDescription>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Approval Requirement</span>
                    <span className="font-medium text-slate-900">
                      {inspectedAction.requiresApproval
                        ? 'Human Approval Required'
                        : 'Auto-Authorized'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Created</span>
                    <span className="font-mono tabular-nums">
                      {formatDateTime(inspectedAction.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Executed</span>
                    <span className="font-mono tabular-nums">
                      {formatDateTime(inspectedAction.executedAt)}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-slate-900 mb-1.5">Payload</div>
                  <pre className="rounded-md border border-slate-200 bg-slate-900 text-slate-100 p-4 font-mono text-xs overflow-x-auto">
                    {JSON.stringify(inspectedAction.payload || {}, null, 2)}
                  </pre>
                </div>

                {inspectedAction.executionResult ? (
                  <div>
                    <div className="font-semibold text-emerald-800 mb-1.5">Execution Result</div>
                    <pre className="rounded-md border border-emerald-200 bg-emerald-50 text-emerald-950 p-4 font-mono text-xs overflow-x-auto">
                      {typeof inspectedAction.executionResult === 'string'
                        ? inspectedAction.executionResult
                        : JSON.stringify(inspectedAction.executionResult, null, 2)}
                    </pre>
                  </div>
                ) : null}

                <div className="pt-2 flex gap-2">
                  <Button size="sm" asChild>
                    <Link to={`/approvals?actionId=${encodeURIComponent(inspectedAction.id)}`}>
                      Open in Approval Centre
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/tickets/${encodeURIComponent(inspectedAction.ticketId)}`}>
                      View Ticket
                    </Link>
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
