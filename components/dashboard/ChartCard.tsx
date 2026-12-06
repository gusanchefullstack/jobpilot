import { BarChart3 } from "lucide-react";

import { dashboardCardClassName, dashboardCardTitleClassName } from "@/components/dashboard/styles";
import type { ChartPoint } from "@/types";

export const hasChartData = (data: ChartPoint[]) => data.some((point) => point.value > 0);

type Props = {
  title: string;
  /** False → "No data yet" instead of the chart (Feature 17 empty state). */
  hasData: boolean;
  /** Fixed chart height keeps the layout still while the client chart mounts. */
  heightClassName?: string;
  className?: string;
  children: React.ReactNode;
};

export function ChartCard({ title, hasData, heightClassName = "h-72", className = "", children }: Props) {
  return (
    <section className={`${dashboardCardClassName} flex flex-col p-6 ${className}`}>
      <h2 className={dashboardCardTitleClassName}>{title}</h2>
      <div className={`mt-6 ${heightClassName}`}>
        {hasData ? (
          children
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <BarChart3 aria-hidden className="size-6 text-text-muted" />
            <p className="text-sm text-text-muted">No data yet</p>
          </div>
        )}
      </div>
    </section>
  );
}
