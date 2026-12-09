import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from 'react-router-dom';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

import { AuthProvider } from '@/src/context/AuthContext';
import ProtectedRoute from '@/src/components/auth/ProtectedRoute';

import { AppShell } from '@/src/components/layout/AppShell';

import LoginPage from '@/src/pages/LoginPage';
import DashboardPage from '@/src/pages/DashboardPage';
import TicketsPage from '@/src/pages/TicketsPage';
import TicketDetailPage from '@/src/pages/TicketDetailPage';
import ApprovalsPage from '@/src/pages/ApprovalsPage';
import ActionsPage from '@/src/pages/ActionsPage';
import KnowledgeBasePage from '@/src/pages/KnowledgeBasePage';
import TracesPage from '@/src/pages/TracesPage';
import EvaluationsPage from '@/src/pages/EvaluationsPage';
import SettingsPage from '@/src/pages/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<ProtectedLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/tickets" element={<TicketsPage />} />
                <Route path="/tickets/:ticketId" element={<TicketDetailPage />} />
                <Route path="/approvals" element={<ApprovalsPage />} />
                <Route path="/actions" element={<ActionsPage />} />
                <Route path="/knowledge" element={<KnowledgeBasePage />} />
                <Route path="/traces" element={<TracesPage />} />
                <Route path="/evaluations" element={<EvaluationsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <Toaster position="top-right" richColors closeButton />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}