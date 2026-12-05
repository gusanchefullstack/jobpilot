import type { ActivityEntry, ChartPoint, DashboardStats } from "@/types";

// Mock dashboard data (Feature 14). Each export is replaced by a real source:
// stats → Feature 15 (DB), activity → Feature 16 (DB), chart series → Feature 17 (PostHog).
// Values follow context/designs/dashboard.png.

export const MOCK_DASHBOARD_STATS: DashboardStats = {
  totalJobs: 284,
  avgMatchRate: 82,
  companiesResearched: 35,
  jobsThisWeek: 28,
  totalJobsTrend: 12,
  avgMatchRateTrend: 3,
};

export const MOCK_RECENT_ACTIVITY: ActivityEntry[] = [
  { id: "a1", kind: "jobs_found", title: "Found 8 jobs for Frontend Engineer", timeLabel: "10 mins ago" },
  { id: "a2", kind: "company_researched", title: "Researched Stripe", timeLabel: "1 hour ago" },
  { id: "a3", kind: "jobs_found", title: "Found 12 jobs for React Developer", timeLabel: "2 hours ago" },
  { id: "a4", kind: "company_researched", title: "Researched Vercel", timeLabel: "Yesterday" },
  { id: "a5", kind: "jobs_found", title: "Found 10 jobs for Full Stack Engineer", timeLabel: "Yesterday" },
];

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
