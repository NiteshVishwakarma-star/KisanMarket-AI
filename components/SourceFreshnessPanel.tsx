'use client';

import React from 'react';
import { Database, Clock, AlertTriangle, CheckCircle2, WifiOff } from 'lucide-react';

interface SourceFreshnessPanelProps {
  source: string;
  lastUpdated?: string | null;
  availability: 'live' | 'cached' | 'reference' | 'offline' | 'unavailable';
  isStale?: boolean;
  staleMessage?: string;
}

export default function SourceFreshnessPanel({
  source,
  lastUpdated,
  availability,
  isStale = false,
  staleMessage,
}: SourceFreshnessPanelProps) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Not available';

  const statusMeta = {
    live: {
      label: 'Live Data Connected',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      Icon: CheckCircle2,
    },
    cached: {
      label: isStale ? 'Cached Data (May Be Outdated)' : 'Cached Data',
      cls: isStale
        ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      Icon: isStale ? AlertTriangle : CheckCircle2,
    },
    reference: {
      label: 'Baseline Snapshot (Not Live)',
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      Icon: AlertTriangle,
    },
    offline: {
      label: 'Offline Cached View',
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      Icon: WifiOff,
    },
    unavailable: {
      label: 'Data Temporarily Unavailable',
      cls: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
      Icon: AlertTriangle,
    },
  }[availability];

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="rounded-xl border border-border bg-card/80 p-3.5 text-xs sm:text-sm space-y-2 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Database className="h-4 w-4 text-primary flex-shrink-0" />
          <span className="font-semibold text-foreground">Data Source:</span>
          <span>{source}</span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold text-xs ${statusMeta.cls}`}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          {statusMeta.label}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          Last Updated: {formattedTime}
        </span>
        {(isStale || staleMessage) && (
          <span className="text-amber-700 dark:text-amber-300 font-medium">
            {staleMessage || 'Verify local mandi/field rates before commercial transactions.'}
          </span>
        )}
      </div>
    </div>
  );
}
