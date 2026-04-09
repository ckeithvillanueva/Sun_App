import { colors } from './colors';

export const UV_MAX = 12;

export const UV_THRESHOLDS = [
  { max: 2,  status: 'low',       label: 'Low',       color: colors.jungleGreen,  notify: false, action: 'No protection needed.'                                  },
  { max: 5,  status: 'moderate',  label: 'Moderate',  color: colors.saffron,      notify: false, action: 'Apply SPF 30 for extended outdoor time.'                 },
  { max: 7,  status: 'high',      label: 'High',      color: colors.saffron,      notify: true,  action: 'Apply SPF 30+. Wear a hat.'                              },
  { max: 10, status: 'very_high', label: 'Very High', color: colors.lobsterPink,  notify: true,  action: 'Apply SPF 50+. Seek shade between 10am–4pm.'             },
  { max: 12, status: 'extreme',   label: 'Extreme',   color: colors.lobsterPink,  notify: true,  action: 'Avoid outdoors if possible. SPF 50+ if you must go out.' },
] as const;

export type UVStatus = typeof UV_THRESHOLDS[number]['status'];

export function getUVStatus(uv: number) {
  return UV_THRESHOLDS.find(t => uv <= t.max) ?? UV_THRESHOLDS.at(-1)!;
}

// Arc gauge math — top semicircle, sweeps left (9 o'clock) → right (3 o'clock)
export function uvToArcPath(uv: number, R: number, cx: number, cy: number): string {
  const startAngle = Math.PI;
  const endAngle   = Math.PI + (uv / UV_MAX) * Math.PI;
  const x1 = cx + R * Math.cos(startAngle);
  const y1 = cy + R * Math.sin(startAngle);
  const x2 = cx + R * Math.cos(endAngle);
  const y2 = cy + R * Math.sin(endAngle);
  const largeArcFlag = uv / UV_MAX > 0.5 ? 1 : 0;
  return `M ${x1} ${y1} A ${R} ${R} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
}

// Sun dot position — midpoint of ring thickness at tip of fill arc
export function uvToSunDot(
  uv: number,
  outerR: number,
  innerR: number,
  cx: number,
  cy: number
): { x: number; y: number } {
  const midR  = (outerR + innerR) / 2;
  const angle = Math.PI + (uv / UV_MAX) * Math.PI;
  return {
    x: cx + midR * Math.cos(angle),
    y: cy + midR * Math.sin(angle),
  };
}
