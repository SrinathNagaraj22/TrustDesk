import { useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Ticket,
  X,
  Zap,
} from 'lucide-react';

import { toast } from 'sonner';

import { cn } from '@/src/lib/utils';
import { ticketApi } from '@/src/api/ticketApi';
import { actionApi } from '@/src/api/actionApi';
import { isActionPendingApproval } from '@/src/api/normalizers';
import { Input } from '@/src/components/ui/input';
import { useAuth } from '@/src/context/AuthContext';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/tickets', label: 'Tickets', icon: Ticket },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/approvals', label: 'Approvals', icon: CheckSquare, showPendingCount: true },
      { to: '/actions', label: 'Actions', icon: Zap },
      { to: '/knowledge', label: 'Knowledge Base', icon: BookOpen },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { to: '/traces', label: 'AI Traces', icon: Activity },
      { to: '/evaluations', label: 'Evaluations', icon: BarChart3 },
    ],
  },
  {
    label: 'Settings',
    items: [
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

function SidebarContent({ pendingApprovalsCount, onNavigate }) {
  return (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-14 items-center gap-2.5 px-5 border-b border-slate-200 shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-600 text-white shrink-0">
          <ShieldCheck className="h-4.5 w-4.5" />
        </div>

        <span className="font-display text-base font-bold tracking-tight text-slate-900">
          TrustDesk
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {group.label}
            </div>

            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        )
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </span>

                      {item.showPendingCount && pendingApprovalsCount > 0 && (
                        <span className="font-mono text-xs font-semibold text-amber-700">
                          {pendingApprovalsCount}
                        </span>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
        <div className="font-medium text-slate-700">Policy-Grounded Ops</div>
        <div className="mt-0.5 text-[11px] text-slate-400">
          Human approval enforced for sensitive actions
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }) {
  const navigate = useNavigate();

  const { user, logout } = useAuth();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const ticketsQuery = useQuery({
    queryKey: ['tickets'],
    queryFn: ticketApi.getTickets,
    retry: 1,
    staleTime: 30000,
  });

  const tickets = ticketsQuery.data || [];

  const actionsQuery = useQuery({
    queryKey: ['all-actions', tickets.map((t) => t.id).join(',')],
    queryFn: () => actionApi.getAllActionsFromTickets(tickets),
    enabled: tickets.length > 0,
    staleTime: 20000,
  });

  const pendingActions = useMemo(() => {
    return (actionsQuery.data || []).filter(
      (action) => isActionPendingApproval(action.status)
    );
  }, [actionsQuery.data]);

  const searchResults = useMemo(() => {
    const query = globalQuery.trim().toLowerCase();

    if (!query) return [];

    return tickets
      .filter(
        (ticket) =>
          ticket.id.toLowerCase().includes(query) ||
          ticket.subject.toLowerCase().includes(query) ||
          ticket.customer.name.toLowerCase().includes(query)
      )
      .slice(0, 5);
  }, [globalQuery, tickets]);

  function handleSearchSubmit(event) {
    event.preventDefault();

    const query = globalQuery.trim();

    if (!query) return;

    if (searchResults.length === 1) {
      navigate(`/tickets/${encodeURIComponent(searchResults[0].id)}`);
    } else {
      navigate(`/tickets?q=${encodeURIComponent(query)}`);
    }

    setGlobalQuery('');
  }

  async function handleLogout() {
    setProfileOpen(false);

    await logout();

    toast.success('You have been signed out');

    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent pendingApprovalsCount={pendingActions.length} />
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
          />

          <div className="relative z-10 w-64 max-w-[80vw] h-full">
            <SidebarContent
              pendingApprovalsCount={pendingActions.length}
              onNavigate={() => setMobileNavOpen(false)}
            />

            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-3.5 rounded-md p-1.5 text-slate-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-md p-2 text-slate-600"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form
              onSubmit={handleSearchSubmit}
              className="relative flex-1 max-w-md"
            >
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />

              <Input
                value={globalQuery}
                onChange={(event) => setGlobalQuery(event.target.value)}
                placeholder="Search tickets by ID, customer, or subject..."
                className="pl-9 h-9 bg-slate-50/70"
              />

              {globalQuery.trim() && (
                <div className="absolute left-0 right-0 top-10 z-40 rounded-md border border-slate-200 bg-white shadow-lg overflow-hidden">
                  {searchResults.length > 0 ? (
                    <ul className="divide-y divide-slate-100">
                      {searchResults.map((ticket) => (
                        <li key={ticket.id}>
                          <button
                            type="button"
                            onClick={() => {
                              navigate(`/tickets/${encodeURIComponent(ticket.id)}`);
                              setGlobalQuery('');
                            }}
                            className="w-full px-3 py-2 text-left hover:bg-slate-50"
                          >
                            <div className="text-xs font-medium text-slate-900">
                              {ticket.subject}
                            </div>

                            <div className="text-[11px] text-slate-500">
                              {ticket.customer.name} · {ticket.id}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        navigate(`/knowledge?q=${encodeURIComponent(globalQuery.trim())}`);
                        setGlobalQuery('');
                      }}
                      className="w-full px-3 py-2.5 text-left text-xs text-blue-700"
                    >
                      Search Knowledge Base
                    </button>
                  )}
                </div>
              )}
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((value) => !value);
                  setProfileOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-md border border-slate-200"
              >
                <Bell className="h-4 w-4" />

                {pendingActions.length > 0 && (
                  <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-lg border border-slate-200 bg-white shadow-lg z-40">
                  <div className="px-4 py-3 border-b border-slate-100 flex justify-between">
                    <span className="text-xs font-semibold">
                      Pending Approvals
                    </span>

                    <span className="font-mono text-xs">
                      {pendingActions.length}
                    </span>
                  </div>

                  {pendingActions.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-500">
                      No pending approvals.
                    </div>
                  ) : (
                    pendingActions.slice(0, 5).map((action) => (
                      <button
                        key={action.id}
                        onClick={() => {
                          setNotificationsOpen(false);
                          navigate('/approvals');
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-slate-50"
                      >
                        <div className="text-xs font-medium">
                          {action.toolName}
                        </div>

                        <div className="text-[11px] text-slate-500">
                          Ticket {action.ticketId}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((value) => !value);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 hover:bg-slate-50"
              >
                <div className="h-7 w-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                  {user?.email?.charAt(0)?.toUpperCase() || 'A'}
                </div>

                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-medium text-slate-900">
                    Operations Lead
                  </div>

                  <div className="text-[10px] text-slate-500">
                    {user?.email}
                  </div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-lg border border-slate-200 bg-white shadow-lg z-40 py-1.5">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <div className="text-xs font-semibold text-slate-900">
                      Operations Lead
                    </div>

                    <div className="text-[11px] text-slate-500">
                      {user?.email}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/approvals');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-slate-50"
                  >
                    Approval Centre
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-slate-50"
                  >
                    API &amp; Environment Settings
                  </button>

                  <div className="border-t border-slate-100 my-1" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}