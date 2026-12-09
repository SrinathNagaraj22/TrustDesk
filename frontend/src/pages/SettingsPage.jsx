import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, RefreshCw, RotateCcw, Server, ShieldCheck, XCircle } from 'lucide-react';
import {
  getApiBaseUrl,
  getDefaultApiBaseUrl,
  setApiBaseUrl,
} from '@/src/api/client';
import { ticketApi } from '@/src/api/ticketApi';
import { INTEGRATION_REGISTRY } from '@/src/api/observabilityApi';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl);
  const [testing, setTesting] = useState(false);
  const [connectionResult, setConnectionResult] = useState(null);

  function handleSaveUrl(e) {
    e.preventDefault();
    if (!apiUrl.trim()) {
      toast.error('API base URL cannot be empty');
      return;
    }
    setApiBaseUrl(apiUrl.trim());
    queryClient.invalidateQueries();
    toast.success(`API base URL updated to ${getApiBaseUrl()}`);
  }

  function handleResetDefault() {
    const def = getDefaultApiBaseUrl();
    setApiUrl(def);
    setApiBaseUrl('');
    queryClient.invalidateQueries();
    toast.success(`Reset API base URL to ${def}`);
  }

  async function handleTestConnection() {
    setTesting(true);
    const start = performance.now();
    try {
      const tickets = await ticketApi.getTickets();
      const elapsed = Math.round(performance.now() - start);
      setConnectionResult({
        ok: true,
        message: `Connected successfully (${tickets.length} tickets returned in ${elapsed} ms).`,
      });
    } catch (err) {
      setConnectionResult({
        ok: false,
        message: err.message || 'Connection failed',
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Backend API configuration, connectivity diagnostics, and endpoint integration registry.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-slate-500" />
              <CardTitle>Backend API Configuration</CardTitle>
            </div>
            <CardDescription>
              Default URL is configured via VITE_API_BASE_URL ({getDefaultApiBaseUrl()}).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSaveUrl} className="space-y-3">
              <div>
                <label
                  htmlFor="api-base-url"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  API Base URL
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="api-base-url"
                    value={apiUrl}
                    onChange={(e) => setApiUrl(e.target.value)}
                    placeholder="http://localhost:8080"
                    className="font-mono text-xs"
                  />
                  <Button type="submit">Save URL</Button>
                  <Button type="button" variant="outline" onClick={handleResetDefault}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                </div>
              </div>
            </form>

            <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTestConnection}
                disabled={testing}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                {testing ? 'Testing Connection...' : 'Test Backend Connection'}
              </Button>

              {connectionResult ? (
                <div
                  className={`flex items-center gap-1.5 text-xs font-medium ${
                    connectionResult.ok ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {connectionResult.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{connectionResult.message}</span>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <CardTitle>Security &amp; Credential Posture</CardTitle>
            </div>
            <CardDescription>Client-side governance boundaries</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <p>
              All LLM inference, OpenRouter credentials, policy retrieval embeddings, and tool
              executions remain strictly server-side on the TrustDesk backend.
            </p>
            <p>
              Sensitive operational tools require explicit human approval before execution is
              enabled in the Approval Centre.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Endpoint Integration Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Backend API Integration Registry</CardTitle>
          <CardDescription>
            Status of live TrustDesk backend endpoints vs. isolated interfaces pending integration
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Capability</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Endpoint Path</TableHead>
                <TableHead>Integration Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {INTEGRATION_REGISTRY.map((ep) => (
                <TableRow key={`${ep.method}-${ep.path}`}>
                  <TableCell className="text-xs font-medium text-slate-900">
                    <div>{ep.name}</div>
                    {ep.note ? (
                      <div className="text-[11px] text-slate-500 mt-0.5">{ep.note}</div>
                    ) : null}
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-slate-700">
                    {ep.method}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-700">{ep.path}</TableCell>
                  <TableCell>
                    {ep.status === 'available' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Integrated
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                        Pending Integration
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
