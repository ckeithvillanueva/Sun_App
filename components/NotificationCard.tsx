'use client';

import { colors } from '@/lib/colors';
import type { UVStatus } from '@/lib/uv';
import { UV_THRESHOLDS } from '@/lib/uv';

interface NotificationCardProps {
  eventTitle: string;
  eventTime: string;      // formatted, e.g. "2:30 PM"
  location: string;
  uvIndex: number;
  status: UVStatus;
  action: string;
  onDismiss?: () => void;
}

export default function NotificationCard({
  eventTitle,
  eventTime,
  location,
  uvIndex,
  status,
  action,
  onDismiss,
}: NotificationCardProps) {
  const uvStatus = UV_THRESHOLDS.find(t => t.status === status) ?? UV_THRESHOLDS.at(-1)!;

  return (
    <div
      className="w-full max-w-sm rounded-2xl overflow-hidden shadow-xl"
      style={{ backgroundColor: colors.darkTeal }}
    >
      {/* Color bar at top */}
      <div className="h-1 w-full" style={{ backgroundColor: uvStatus.color }} />

      <div className="p-4 flex flex-col gap-3">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: uvStatus.color }}>
              UV Alert
            </span>
            <span className="font-semibold text-sm" style={{ color: colors.sandDune }}>
              {eventTitle}
            </span>
          </div>
          <div
            className="flex-shrink-0 rounded-lg px-2 py-1"
            style={{ backgroundColor: colors.deepSpaceBlue }}
          >
            <span style={{ color: colors.saffron, fontSize: 18, fontWeight: 700 }}>
              {uvIndex.toFixed(0)}
            </span>
          </div>
        </div>

        {/* Event details */}
        <div className="flex flex-col gap-0.5">
          <span style={{ color: colors.coolSteel, fontSize: 12 }}>
            {eventTime} · {location}
          </span>
        </div>

        {/* Action */}
        <p className="text-sm leading-relaxed" style={{ color: colors.sandDune }}>
          {action}
        </p>

        {/* Dismiss button */}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="self-end text-xs px-3 py-1.5 rounded-lg transition-opacity active:opacity-70"
            style={{ backgroundColor: colors.deepSpaceBlue, color: colors.coolSteel }}
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
