/**
 * Shared chart palette for the light, Unity-UI-Kit-aligned theme.
 * Centralising these constants keeps every Recharts chart visually
 * consistent with the rest of the dashboard.
 */
export const chartTheme = {
  grid: "#E5E7EB",
  axis: "#9CA3AF",
  axisLabel: "#6B7280",
  tooltipBg: "#FFFFFF",
  tooltipBorder: "#E5E7EB",
  tooltipText: "#1F2937",
  primary: "#1F2937",
  positive: "#10B981",
  negative: "#EF4444",
  warning: "#F59E0B",
  info: "#0EA5E9",
  accent: "#16284D",
  muted: "#9CA3AF",
} as const;

export const tooltipContentStyle = {
  background: chartTheme.tooltipBg,
  border: `1px solid ${chartTheme.tooltipBorder}`,
  borderRadius: 12,
  boxShadow: "0 8px 24px -12px rgba(22, 40, 77, 0.18)",
  color: chartTheme.tooltipText,
} as const;

export const tooltipLabelStyle = {
  color: chartTheme.tooltipText,
  fontWeight: 600,
} as const;

export const axisTick = {
  fill: chartTheme.axis,
  fontSize: 11,
} as const;
