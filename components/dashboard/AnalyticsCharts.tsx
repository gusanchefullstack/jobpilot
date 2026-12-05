"use client";

import { useId, useSyncExternalStore } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";

import type { ChartPoint } from "@/types";

// Recharts draws SVG, so colours are passed as token CSS variables (globals.css
// always emits them) — never hex. ui-tokens "Dashboard Chart Colors".
const AXIS_TICK = { fill: "var(--color-chart-axis)", fontSize: 12 };
const GRID_STROKE = "var(--color-border)";
const CHART_STYLE = { width: "100%", height: "100%" };
const CHART_MARGIN = { top: 4, right: 4, bottom: 0, left: -12 };

const TOOLTIP_PROPS = {
  contentStyle: {
    background: "var(--color-surface)",
    border: "1px solid var(--color-border)",
    borderRadius: 8,
    boxShadow: "0 1px 3px rgb(0 0 0 / 0.1)",
    fontSize: 12,
  },
  labelStyle: { color: "var(--color-text-secondary)", marginBottom: 2 },
  itemStyle: { color: "var(--color-text-primary)", fontWeight: 500, padding: 0 },
} as const;

type ChartProps = { data: ChartPoint[] };

// Recharts uses Math.random() while rendering (unstable during a Cache Components
// prerender) and needs the measured container width anyway, so charts render only
// in the browser. ChartCard's fixed height holds their space until they mount.
const noopSubscribe = () => () => {};
function useIsClient(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

function BarSeriesChart({ data, color, unit }: ChartProps & { color: string; unit: string }) {
  if (!useIsClient()) return null;
  return (
    <BarChart responsive style={CHART_STYLE} data={data} margin={CHART_MARGIN}>
      <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="4 4" />
      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={AXIS_TICK} tickMargin={12} />
      <YAxis axisLine={false} tickLine={false} tick={AXIS_TICK} allowDecimals={false} width={40} />
      <Tooltip
        {...TOOLTIP_PROPS}
        cursor={{ fill: "var(--color-surface-secondary)" }}
        formatter={(value) => [value, unit]}
      />
      <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={40} />
    </BarChart>
  );
}

export function ResearchActivityChart({ data }: ChartProps) {
  return <BarSeriesChart data={data} color="var(--color-info)" unit="Companies researched" />;
}

export function ScoreDistributionChart({ data }: ChartProps) {
  return <BarSeriesChart data={data} color="var(--color-success)" unit="Jobs" />;
}

export function JobsOverTimeChart({ data }: ChartProps) {
  const fillId = `jobs-over-time-fill-${useId().replace(/:/g, "")}`;
  if (!useIsClient()) return null;

  return (
    <AreaChart responsive style={CHART_STYLE} data={data} margin={CHART_MARGIN}>
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: "var(--color-accent)", stopOpacity: 0.2 }} />
          <stop offset="100%" style={{ stopColor: "var(--color-accent)", stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="4 4" />
      <XAxis dataKey="label" axisLine={false} tickLine={false} tick={AXIS_TICK} tickMargin={12} />
      <YAxis axisLine={false} tickLine={false} tick={AXIS_TICK} allowDecimals={false} width={40} />
      <Tooltip
        {...TOOLTIP_PROPS}
        cursor={{ stroke: "var(--color-border)" }}
        formatter={(value) => [value, "Jobs found"]}
      />
      <Area
        type="monotone"
        dataKey="value"
        stroke="var(--color-accent)"
        strokeWidth={3}
        fill={`url(#${fillId})`}
        activeDot={{ r: 5, fill: "var(--color-accent)", stroke: "var(--color-surface)", strokeWidth: 2 }}
      />
    </AreaChart>
  );
}
