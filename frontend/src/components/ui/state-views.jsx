import { AlertCircle, Inbox, Info, RefreshCw } from 'lucide-react';
import { Button } from './button';
import { Card, CardContent } from './card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';
import { Skeleton } from './skeleton';

export function TableSkeleton({ rows = 6, columns = 6 }) {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="flex items-center gap-4 px-4 py-3.5">
          {Array.from({ length: columns }).map((__, cIdx) => (
            <Skeleton
              key={cIdx}
              className={`h-4 ${cIdx === 0 ? 'w-20' : cIdx === 2 ? 'flex-1' : 'w-24'}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <Card key={idx}>
          <CardContent className="p-4 space-y-2.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 mb-3">
        <Icon className="h-5 w-5" />
      </div>
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      {description ? (
        <p className="mt-1 max-w-md text-xs text-slate-500 leading-relaxed">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <Button variant="outline" size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load backend data',
  error,
  onRetry,
  endpoint,
}) {
  const message =
    error?.isNetworkError
      ? `Cannot reach TrustDesk backend API${endpoint ? ` (${endpoint})` : ''}. Ensure the backend server is running and reachable.`
      : error?.message || 'An unexpected error occurred while fetching data.';

  return (
    <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 text-left">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-red-900">{title}</h4>
          <p className="mt-1 text-xs text-red-800 leading-relaxed">{message}</p>
          {onRetry ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-3 border-red-200 bg-white text-red-700 hover:bg-red-50"
              onClick={onRetry}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Request
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function PendingIntegrationBanner({ title, endpoint, description }) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-amber-900">{title}</span>
            {endpoint ? (
              <code className="rounded border border-amber-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-amber-900">
                {endpoint}
              </code>
            ) : null}
            <span className="text-xs font-medium text-amber-800">· Pending Backend Integration</span>
          </div>
          {description ? (
            <p className="mt-1 text-xs text-amber-800 leading-relaxed">{description}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  isPending = false,
  onConfirm,
  children,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant}
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? 'Processing...' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
