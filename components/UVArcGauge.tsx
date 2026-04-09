'use client';

import { colors } from '@/lib/colors';
import { UV_MAX, uvToArcPath, uvToSunDot, getUVStatus } from '@/lib/uv';

// Matches Figma: ellipse 260×260, centered in 390px wide panel, top offset 20px
// Matches CLAUDE.md spec and verified against Figma metadata
const OUTER_R    = 130;
const INNER_R    = OUTER_R * 0.66; // 85.8 — matches Figma INNER_RATIO
const MID_R      = (OUTER_R + INNER_R) / 2; // 107.9 — arcs drawn here so stroke spans INNER→OUTER
const STROKE     = OUTER_R - INNER_R;       // 44.2px — verified against Figma ellipse dimensions
const CX         = 195; // 65 + 130 — center of 260px ellipse in 390px panel
const CY         = 150; // 20 + 130 — matches Figma ellipse position
const WIDTH      = 390;
const HEIGHT     = 230;
const SUN_DOT_R  = 8;
const SUN_GLOW_R = 14;

interface UVArcGaugeProps {
  uv: number;
}

export default function UVArcGauge({ uv }: UVArcGaugeProps) {
  const clamped  = Math.min(Math.max(uv, 0), UV_MAX);
  const uvStatus = getUVStatus(clamped);
  const arcColor = uvStatus.color;

  // Draw arcs at MID_R so stroke is centered between inner and outer edges
  const trackPath = uvToArcPath(UV_MAX, MID_R, CX, CY);
  const fillPath  = uvToArcPath(clamped, MID_R, CX, CY);
  const dot       = uvToSunDot(clamped, OUTER_R, INNER_R, CX, CY);

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block' }}
    >
      <defs>
        {/* Only show the top half — clip everything at or below CY */}
        <clipPath id="top-half">
          <rect x={0} y={0} width={WIDTH} height={CY} />
        </clipPath>
      </defs>

      <g clipPath="url(#top-half)">
        {/* Track arc — full semicircle */}
        <path
          d={trackPath}
          stroke="#1E3A40"
          strokeWidth={STROKE}
          strokeLinecap="butt"
          fill="none"
        />

        {/* Fill arc — proportional to UV */}
        {clamped > 0 && (
          <path
            d={fillPath}
            stroke={arcColor}
            strokeWidth={STROKE}
            strokeLinecap="butt"
            fill="none"
          />
        )}
      </g>

      {/* Sun glow + dot drawn outside clip so they're fully visible at the arc tip */}
      <circle cx={dot.x} cy={dot.y} r={SUN_GLOW_R} fill={arcColor} opacity={0.35} />
      <circle cx={dot.x} cy={dot.y} r={SUN_DOT_R} fill={colors.saffron} />
    </svg>
  );
}
