import type { ChartPoint } from "@/types";

// Mock dashboard data (Feature 14). Each export is replaced by a real source:
// stats → Feature 15 and activity → Feature 16 (done: lib/dashboard-data.ts),
// chart series → Feature 17 (PostHog).
// Values follow context/designs/dashboard.png.

export const MOCK_RESEARCH_ACTIVITY: ChartPoint[] = [
  { label: "Mon", value: 2 },
  { label: "Tue", value: 5 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 8 },
  { label: "Fri", value: 12 },
  { label: "Sat", value: 4 },
  { label: "Sun", value: 1 },
];

export const MOCK_JOBS_OVER_TIME: ChartPoint[] = [
  { label: "Mon", value: 12 },
  { label: "Tue", value: 45 },
  { label: "Wed", value: 32 },
  { label: "Thu", value: 58 },
  { label: "Fri", value: 85 },
  { label: "Sat", value: 38 },
  { label: "Sun", value: 10 },
];

export const MOCK_SCORE_DISTRIBUTION: ChartPoint[] = [
  { label: "50-60%", value: 5 },
  { label: "60-70%", value: 15 },
  { label: "70-80%", value: 45 },
  { label: "80-90%", value: 85 },
  { label: "90-100%", value: 35 },
];
