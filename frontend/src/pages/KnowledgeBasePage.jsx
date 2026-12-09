import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, FileText, Search } from 'lucide-react';
import { knowledgeApi, POLICY_LIBRARY_CATALOG } from '@/src/api/knowledgeApi';
import { getApiBaseUrl } from '@/src/api/client';
import { cn } from '@/src/lib/utils';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import { Input } from '@/src/components/ui/input';
import { Skeleton } from '@/src/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/state-views';

export default function KnowledgeBasePage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || POLICY_LIBRARY_CATALOG[0].query;
  const [inputValue, setInputValue] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setInputValue(q);
      setActiveQuery(q);
    }
  }, [searchParams]);

  const searchQuery = useQuery({
    queryKey: ['knowledge-search', activeQuery],
    queryFn: () => knowledgeApi.searchKnowledge(activeQuery),
    enabled: Boolean(activeQuery.trim()),
    retry: 1,
  });

  const documents = searchQuery.data || [];

  function handleSubmit(e) {
    e.preventDefault();
    if (!inputValue.trim()) return;
    setActiveQuery(inputValue.trim());
  }

  function handleSelectPolicy(policy) {
    setInputValue(policy.query);
    setActiveQuery(policy.query);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Knowledge Base</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Searchable company policy and security playbook library used to ground AI responses.
        </p>
      </div>

      {/* Search Form */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Search policies (e.g. Refund Policy, 30 days, warranty, security)..."
                className="pl-9"
              />
            </div>
            <Button type="submit" disabled={!inputValue.trim() || searchQuery.isFetching}>
              Search Knowledge
            </Button>
          </form>
        </CardContent>
      </Card>

      {searchQuery.isError ? (
        <ErrorState
          title="Knowledge search failed"
          error={searchQuery.error}
          endpoint={`${getApiBaseUrl()}/api/knowledge/search?q=${encodeURIComponent(activeQuery)}`}
          onRetry={() => searchQuery.refetch()}
        />
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Policy Document Catalog */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Policy Documents</CardTitle>
            <CardDescription>Select a document to retrieve from backend search</CardDescription>
          </CardHeader>
          <CardContent className="p-2">
            <ul className="divide-y divide-slate-100">
              {POLICY_LIBRARY_CATALOG.map((policy) => {
                const isSelected =
                  activeQuery.toLowerCase() === policy.query.toLowerCase();
                return (
                  <li key={policy.title}>
                    <button
                      type="button"
                      onClick={() => handleSelectPolicy(policy)}
                      className={cn(
                        'w-full px-3 py-2.5 text-left rounded-md transition-colors flex items-start justify-between gap-2 cursor-pointer',
                        isSelected
                          ? 'bg-blue-50 text-blue-800'
                          : 'hover:bg-slate-50 text-slate-800'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{policy.title}</div>
                        <div className="text-[11px] text-slate-500">{policy.category}</div>
                      </div>
                      <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>

        {/* Search Results & Document Viewer */}
        <div className="lg:col-span-8 space-y-4">
          {searchQuery.isLoading ? (
            <Card>
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-72" />
                <Skeleton className="h-40 w-full" />
              </CardContent>
            </Card>
          ) : documents.length === 0 ? (
            <Card>
              <CardContent className="p-4">
                <EmptyState
                  icon={BookOpen}
                  title="No matching policy documents"
                  description={`No documents were returned for "${activeQuery}". Try another query or verify the backend knowledge index.`}
                />
              </CardContent>
            </Card>
          ) : (
            documents.map((doc, idx) => (
              <Card key={`${doc.id}-${idx}`}>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <CardTitle className="text-base">{doc.title}</CardTitle>
                    <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
                      <span>ID: {doc.id || '—'}</span>
                      {doc.version ? <span>v{doc.version}</span> : null}
                    </div>
                  </div>
                  <CardDescription className="font-mono text-[11px]">
                    Source Path: {doc.sourcePath || '—'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border border-slate-100 bg-slate-50/70 p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {doc.content || 'No content returned for this document.'}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
