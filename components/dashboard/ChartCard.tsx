import { BarChart3, CircleAlert, PlugZap } from "lucide-react";

import { dashboardCardClassName, dashboardCardTitleClassName } from "@/components/dashboard/styles";
import type { ChartPoint } from "@/types";

export const hasChartData = (data: ChartPoint[]) => data.some((point) => point.value > 0);

/**
 * ready → the chart · empty → "No data yet" · not_connected → PostHog not configured ·
 * error → read failed · loading → pulsing placeholder (Suspense fallback).
 */
export type ChartCardStatus = "ready" | "empty" | "not_connected" | "error" | "loading";

type Props = {
  title: string;
  status: ChartCardStatus;
  /** Fixed chart height keeps the layout still while data streams in and the client chart mounts. */
  heightClassName?: string;
  className?: string;
  children?: React.ReactNode;
};

const NOTICES = {
  empty: { Icon: BarChart3, iconClass: "text-text-muted", text: "No data yet" },
  not_connected: { Icon: PlugZap, iconClass: "text-text-muted", text: "Analytics isn't connected yet" },
  error: { Icon: CircleAlert, iconClass: "text-error", text: "Couldn't load this chart" },
} as const;

export function ChartCard({ title, status, heightClassName = "h-72", className = "", children }: Props) {
  return (
    <section className={`${dashboardCardClassName} flex flex-col p-6 ${className}`}>
      <h2 className={dashboardCardTitleClassName}>{title}</h2>
      <div className={`mt-6 ${heightClassName}`}>
        {status === "ready" && children}
        {status === "loading" && <div aria-hidden className="h-full animate-pulse rounded-lg bg-border/60" />}
        {(status === "empty" || status === "not_connected" || status === "error") && (
          <ChartNotice status={status} />
        )}
      </div>
    </section>
  );
}

function ChartNotice({ status }: { status: keyof typeof NOTICES }) {
  const { Icon, iconClass, text } = NOTICES[status];
  return (
    <div
      role={status === "error" ? "status" : undefined}
      className="flex h-full flex-col items-center justify-center gap-2 text-center"
    >
      <Icon aria-hidden className={`size-6 ${iconClass}`} />
      <p className="text-sm text-text-muted">{text}</p>
    </div>
  );
}
