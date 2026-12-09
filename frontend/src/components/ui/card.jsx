import * as React from 'react';
import { cn } from '@/src/lib/utils';

export const Card = React.forwardRef(function Card({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-lg border border-slate-200 bg-white text-slate-900',
        className
      )}
      {...props}
    />
  );
});

export const CardHeader = React.forwardRef(function CardHeader(
  { className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn('flex flex-col space-y-1 px-5 py-4 border-b border-slate-100', className)}
      {...props}
    />
  );
});

export const CardTitle = React.forwardRef(function CardTitle(
  { className, ...props },
  ref
) {
  return (
    <h3
      ref={ref}
      className={cn('text-sm font-semibold leading-snug tracking-tight text-slate-900', className)}
      {...props}
    />
  );
});

export const CardDescription = React.forwardRef(function CardDescription(
  { className, ...props },
  ref
) {
  return (
    <p
      ref={ref}
      className={cn('text-xs text-slate-500', className)}
      {...props}
    />
  );
});

export const CardContent = React.forwardRef(function CardContent(
  { className, ...props },
  ref
) {
  return <div ref={ref} className={cn('p-5', className)} {...props} />;
});

export const CardFooter = React.forwardRef(function CardFooter(
  { className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn('flex items-center px-5 py-3 border-t border-slate-100', className)}
      {...props}
    />
  );
});
