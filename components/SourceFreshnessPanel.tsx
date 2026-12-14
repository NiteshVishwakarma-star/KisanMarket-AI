'use client';

import React from 'react';
import { Database, Clock, AlertTriangle, CheckCircle2, WifiOff } from 'lucide-react';

interface SourceFreshnessPanelProps {
  source: string;
  lastUpdated?: string | null;
  latestDataDate?: string | null;
  dataAgeHours?: number | null;
  priceUnit?: string | null;
  availability: 'live' | 'cached' | 'reference' | 'offline' | 'unavailable';
  isStale?: boolean;
  staleMessage?: string;
}

export default function SourceFreshnessPanel({
  source,
  lastUpdated,
  latestDataDate,
  dataAgeHours,
  priceUnit,
  availability,
  isStale = false,
  staleMessage,
}: SourceFreshnessPanelProps) {
  const formattedFetch = lastUpdated
    ? new Date(lastUpdated).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Not recorded';

  const effectiveAvailability =
    isStale && availability === 'live' ? 'cached' : availability;

  const statusMeta = {
    live: {
      label: 'Verified Recent Bulletin',
      cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      Icon: CheckCircle2,
    },
    cached: {
      label: isStale ? 'Stale Historical Data (Not Live)' : 'Cached Bulletin Data',
      cls: isStale
        ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      Icon: isStale ? AlertTriangle : CheckCircle2,
    },
    reference: {
      label: isStale ? 'Stale Historical Snapshot (Not Live)' : 'Verified Historical Dataset',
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
  }[effectiveAvailability];

  const StatusIcon = statusMeta.Icon;

  return (
    <div className="rounded-xl border border-border bg-card/80 p-3.5 text-xs sm:text-sm space-y-2 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Database className="h-4 w-4 text-primary flex-shrink-0" />
          <span className="font-semibold text-foreground">Data Source:</span>
          <span>{source}</span>
          {priceUnit && (
            <span className="px-2 py-0.5 rounded bg-muted text-[11px] font-semibold text-foreground">
              Unit: {priceUnit}
            </span>
          )}
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold text-xs ${statusMeta.cls}`}
        >
          <StatusIcon className="h-3.5 w-3.5" />
          {statusMeta.label}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="inline-flex flex-wrap items-center gap-2">
          <Clock className="h-3.5 w-3.5" />
          <span>
            Bulletin Date: <strong className="text-foreground">{latestDataDate || 'Unavailable'}</strong>
          </span>
          {typeof dataAgeHours === 'number' && (
            <span>({Math.round(dataAgeHours)}h age)</span>
          )}
          <span>• Last Checked: {formattedFetch}</span>
        </span>
        {(isStale || staleMessage) && (
          <span className="text-amber-700 dark:text-amber-300 font-medium">
            {staleMessage || 'Bulletin age exceeds freshness threshold. Confirm live local mandi auction rates before selling.'}
          </span>
        )}
      </div>
    </div>
  );
}
