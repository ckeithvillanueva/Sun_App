'use client';

import UVBadge from '@/components/UVBadge';
import { colors } from '@/lib/colors';
import type { CalendarCheckResult } from '@/types';

interface EventUVCardProps {
  result: CalendarCheckResult;
  onClick?: () => void;
}

export default function EventUVCard({ result, onClick }: EventUVCardProps) {
  // Reconstruct event start: notify_at is 45 min before start
  const eventTime = new Date(
    new Date(result.notify_at).getTime() + 45 * 60 * 1000
  ).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-2xl p-4 flex items-start gap-4 transition-opacity active:opacity-70"
      style={{ backgroundColor: colors.darkTeal }}
    >
      {/* UV index indicator */}
      <div
        className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: colors.deepSpaceBlue }}
      >
        <span style={{ color: colors.saffron, fontSize: 18, fontWeight: 700 }}>
          {result.effective_uv.toFixed(0)}
        </span>
      </div>

      {/* Event info */}
      <div className="flex flex-col gap-1 flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span
            className="font-semibold truncate"
            style={{ color: colors.sandDune, fontSize: 15 }}
          >
            {result.event_title}
          </span>
          <UVBadge status={result.status} />
        </div>

        <span style={{ color: colors.coolSteel, fontSize: 12 }}>
          {eventTime} · {result.resolved_location}
        </span>

        {result.location_type === 'outdoor_water' && (
          <span style={{ color: colors.lilaAsh, fontSize: 11 }}>
            Water reflection +{((result.surface_reflection_multiplier - 1) * 100).toFixed(0)}% UV boost
          </span>
        )}

        <span
          className="text-xs leading-relaxed mt-1"
          style={{ color: colors.coolSteel }}
        >
          {result.actions[0]}
        </span>
      </div>
    </button>
  );
}
