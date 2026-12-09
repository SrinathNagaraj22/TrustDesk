import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown, RefreshCw, Search, Ticket as TicketIcon } from 'lucide-react';
import { ticketApi } from '@/src/api/ticketApi';
import { getApiBaseUrl } from '@/src/api/client';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { PriorityText, TicketStatusText } from '@/src/components/ui/status-badge';
import { EmptyState, ErrorState, TableSkeleton } from '@/src/components/ui/state-views';

const PRIORITY_RANK = {
  urgent: 4,
  critical: 4,
  high: 3,
  medium: 2,
  normal: 2,
  low: 1,
};

export default function TicketsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_desc');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setSearch(q);
    }
  }, [searchParams]);

  const ticketsQuery = useQuery({
    queryKey: ['tickets'],
    queryFn: ticketApi.getTickets,
    retry: 1,
  });

  const tickets = ticketsQuery.data || [];

  const filterOptions = useMemo(() => {
    const priorities = new Set();
    const statuses = new Set();
    const categories = new Set();
    for (const t of tickets) {
      if (t.priority && t.priority !== '—') priorities.add(t.priority);
      if (t.status && t.status !== '—') statuses.add(t.status);
      if (t.category && t.category !== '—') categories.add(t.category);
    }
    return {
      priorities: Array.from(priorities),
      statuses: Array.from(statuses),
      categories: Array.from(categories),
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tickets.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (q) {
        const hay = [
          t.id,
          t.customer.name,
          t.customer.email,
          t.subject,
          t.category,
          t.status,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'created_asc') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === 'priority_desc') {
        const pa = PRIORITY_RANK[String(a.priority).toLowerCase()] || 0;
        const pb = PRIORITY_RANK[String(b.priority).toLowerCase()] || 0;
        return pb - pa;
      }
      if (sortBy === 'id_asc') {
        return a.id.localeCompare(b.id);
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [tickets, search, priorityFilter, statusFilter, categoryFilter, sortBy]);

  function clearFilters() {
    setSearch('');
    setPriorityFilter('all');
    setStatusFilter('all');
    setCategoryFilter('all');
    setSearchParams({});
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Tickets</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Search, filter, and open customer support requests for policy-grounded triage and drafting.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {filteredTickets.length} of {tickets.length} tickets
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => ticketsQuery.refetch()}
            disabled={ticketsQuery.isFetching}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${ticketsQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {ticketsQuery.isError ? (
        <ErrorState
          title="Failed to load tickets"
          error={ticketsQuery.error}
          endpoint={`${getApiBaseUrl()}/api/tickets`}
          onRetry={() => ticketsQuery.refetch()}
        />
      ) : null}

      {/* Filter Toolbar */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Ticket ID, customer, or subject..."
                className="pl-9"
              />
            </div>

            <div className="lg:col-span-2">
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger aria-label="Filter by priority">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  {filterOptions.priorities.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger aria-label="Filter by status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {filterOptions.statuses.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger aria-label="Filter by category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {filterOptions.categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="lg:col-span-2">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger aria-label="Sort tickets">
                  <div className="flex items-center gap-1.5">
                    <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <SelectValue placeholder="Sort" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_desc">Newest First</SelectItem>
                  <SelectItem value="created_asc">Oldest First</SelectItem>
                  <SelectItem value="priority_desc">Highest Priority</SelectItem>
                  <SelectItem value="id_asc">Ticket ID (A–Z)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tickets Table */}
      <Card>
        <CardContent className="p-0">
          {ticketsQuery.isLoading ? (
            <TableSkeleton rows={7} columns={8} />
          ) : filteredTickets.length === 0 ? (
            <EmptyState
              icon={TicketIcon}
              title="No matching tickets"
              description={
                tickets.length === 0
                  ? 'No tickets were returned by the backend API.'
                  : 'Try adjusting your search query or active filters.'
              }
              actionLabel={tickets.length > 0 ? 'Clear Filters' : undefined}
              onAction={tickets.length > 0 ? clearFilters : undefined}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Sentiment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTickets.map((ticket) => (
                  <TableRow
                    key={ticket.id}
                    onClick={() => navigate(`/tickets/${encodeURIComponent(ticket.id)}`)}
                    className="cursor-pointer"
                  >
                    <TableCell className="font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                      {ticket.id}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-xs font-medium text-slate-900">
                        {ticket.customer.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{ticket.customer.email}</div>
                    </TableCell>
                    <TableCell className="max-w-[280px]">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {ticket.subject}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                      {ticket.category}
                    </TableCell>
                    <TableCell>
                      <PriorityText priority={ticket.priority} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 capitalize whitespace-nowrap">
                      {ticket.sentiment}
                    </TableCell>
                    <TableCell>
                      <TicketStatusText status={ticket.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(ticket.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
