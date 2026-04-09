'use client';

import { UV_THRESHOLDS, type UVStatus } from '@/lib/uv';

interface UVBadgeProps {
  uv?: number;
  status?: UVStatus;
}

export default function UVBadge({ uv, status }: UVBadgeProps) {
  const resolved = status
    ? UV_THRESHOLDS.find(t => t.status === status) ?? UV_THRESHOLDS.at(-1)!
    : UV_THRESHOLDS.find(t => (uv ?? 0) <= t.max) ?? UV_THRESHOLDS.at(-1)!;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        paddingInline: 10,
        paddingBlock: 4,
        borderRadius: 999,
        backgroundColor: resolved.color + '26', // ~15% opacity tint
        border: `1px solid ${resolved.color}`,
        color: resolved.color,
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
      }}
    >
      {resolved.label}
    </span>
  );
}
