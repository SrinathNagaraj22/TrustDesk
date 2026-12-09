import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PlayCircle,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { normalizeActionStatus } from '@/src/api/normalizers';

const STATUS_CONFIG = {
  Approved: {
    icon: CheckCircle2,
    classes: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    label: 'Approved',
  },
  Executed: {
    icon: PlayCircle,
    classes: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    label: 'Executed',
  },
  Completed: {
    icon: CheckCircle2,
    classes: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    label: 'Completed',
  },
  Pending: {
    icon: Clock,
    classes: 'text-amber-800 bg-amber-50 border-amber-200',
    label: 'Pending',
  },
  Requested: {
    icon: Clock,
    classes: 'text-amber-800 bg-amber-50 border-amber-200',
    label: 'Requested',
  },
  Rejected: {
    icon: XCircle,
    classes: 'text-red-700 bg-red-50 border-red-200',
    label: 'Rejected',
  },
  Blocked: {
    icon: ShieldAlert,
    classes: 'text-red-700 bg-red-50 border-red-200',
    label: 'Blocked',
  },
};

export function ActionStatusTag({ status, className }) {
  const normalized = normalizeActionStatus(status);
  const cfg = STATUS_CONFIG[normalized] || {
    icon: Clock,
    classes: 'text-slate-700 bg-slate-50 border-slate-200',
    label: normalized,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        cfg.classes,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function RiskTag({ risk, className }) {
  const level = String(risk || 'Medium').toLowerCase();
  let classes = 'text-amber-800 bg-amber-50 border-amber-200';
  let Icon = AlertTriangle;
  let label = risk || 'Medium';

  if (level === 'high' || level === 'critical') {
    classes = 'text-red-700 bg-red-50 border-red-200';
    Icon = ShieldAlert;
  } else if (level === 'low') {
    classes = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    Icon = CheckCircle2;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap capitalize',
        classes,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function PriorityText({ priority }) {
  const p = String(priority || '—');
  const lower = p.toLowerCase();
  const tone =
    lower === 'urgent' || lower === 'critical' || lower === 'high'
      ? 'text-red-700 font-semibold'
      : lower === 'medium' || lower === 'normal'
        ? 'text-amber-700 font-medium'
        : lower === 'low'
          ? 'text-slate-600'
          : 'text-slate-500';

  return <span className={cn('text-xs capitalize whitespace-nowrap', tone)}>{p}</span>;
}

export function TicketStatusText({ status }) {
  const s = String(status || 'Open');
  const lower = s.toLowerCase();
  const tone =
    lower === 'resolved' || lower === 'closed'
      ? 'text-emerald-700'
      : lower === 'escalated'
        ? 'text-red-700'
        : lower === 'pending' || lower === 'in_progress' || lower === 'in progress'
          ? 'text-amber-700'
          : 'text-blue-700';

  return <span className={cn('text-xs font-medium capitalize whitespace-nowrap', tone)}>{s}</span>;
}
