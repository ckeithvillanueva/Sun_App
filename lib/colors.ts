export const colors = {
  lobsterPink:   '#E15554',  // Alerts, warnings, extreme UV
  saffron:       '#E1BC29',  // UV index number, moderate/high arc, sun dot
  jungleGreen:   '#3BB273',  // Good/low status, CTA buttons, active nav
  darkTeal:      '#0F5257',  // Navigation bar, card surfaces, tile backgrounds
  deepSpaceBlue: '#0B3142',  // App background, main canvas
  lilaAsh:       '#9C92A3',  // Muted labels, secondary info
  thistle:       '#C6B9CD',  // Borders, chart area fills
  lavender:      '#D6D3F0',  // Chart lines, hover states
  ironGrey:      '#4C5760',  // Body text, bottom tags
  coolSteel:     '#93A8AC',  // Secondary text, timestamps
  sandDune:      '#D7CEB2',  // Section headings on dark bg, card text
  khakiBeige:    '#A59E8C',  // Dividers
  dimGrey:       '#66635B',  // Disabled states, code comments
} as const;

export type ColorKey = keyof typeof colors;
