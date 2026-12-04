import "server-only";

import type { Job } from "@/types";

// Feature 09 mock data — DELETE in Feature 11 when getJobsPage() reads the jobs table.
// found_at is an offset from "now" so the relative dates look real on every visit.

type MockJobSeed = {
  company: string;
  title: string;
  location: string;
  salary: string | null;
  score: number | null;
  hoursAgo: number;
};

const SEEDS: readonly MockJobSeed[] = [
  { company: "Vercel", title: "Senior Frontend Engineer", location: "Remote, US", salary: "$160k - $200k", score: 94, hoursAgo: 2 },
  { company: "Stripe", title: "Staff UI Engineer", location: "New York, NY", salary: "$180k - $240k", score: 88, hoursAgo: 26 },
  { company: "Linear", title: "Product Engineer", location: "Remote", salary: "$150k - $190k", score: 96, hoursAgo: 30 },
  { company: "Notion", title: "Frontend Developer", location: "San Francisco, CA", salary: "$130k - $170k", score: 72, hoursAgo: 50 },
  { company: "OpenAI", title: "Design Engineer", location: "San Francisco, CA", salary: "$200k - $280k", score: 91, hoursAgo: 75 },
  { company: "Figma", title: "Software Engineer, Editor", location: "New York, NY", salary: "$170k - $220k", score: 85, hoursAgo: 98 },
  { company: "Shopify", title: "Senior React Developer", location: "Remote, Canada", salary: "$140k - $175k", score: 79, hoursAgo: 4 },
  { company: "Airbnb", title: "Frontend Engineer, Guest Experience", location: "Seattle, WA", salary: "$165k - $210k", score: 67, hoursAgo: 8 },
  { company: "Datadog", title: "Software Engineer, Frontend", location: "Boston, MA", salary: "$145k - $185k", score: 61, hoursAgo: 12 },
  { company: "GitHub", title: "Senior Software Engineer, UI", location: "Remote", salary: "$155k - $195k", score: 83, hoursAgo: 20 },
  { company: "Supabase", title: "Dashboard Engineer", location: "Remote", salary: null, score: 77, hoursAgo: 36 },
  { company: "Cloudflare", title: "Full Stack Engineer", location: "Austin, TX", salary: "$135k - $170k", score: 58, hoursAgo: 44 },
  { company: "Atlassian", title: "Frontend Engineer, Jira", location: "Remote, US", salary: "$125k - $160k", score: 54, hoursAgo: 60 },
  { company: "Plaid", title: "Software Engineer, Web Platform", location: "San Francisco, CA", salary: "$160k - $200k", score: 70, hoursAgo: 66 },
  { company: "Ramp", title: "Frontend Engineer", location: "New York, NY", salary: "$170k - $230k", score: 81, hoursAgo: 80 },
  { company: "Discord", title: "Senior Web Engineer", location: "Remote", salary: "$175k - $220k", score: 69, hoursAgo: 90 },
  { company: "Dropbox", title: "UI Platform Engineer", location: "Remote, US", salary: "$150k - $195k", score: 45, hoursAgo: 110 },
  { company: "Netlify", title: "Developer Experience Engineer", location: "Remote", salary: "$120k - $150k", score: 63, hoursAgo: 130 },
  { company: "Grafana Labs", title: "Frontend Engineer, Dashboards", location: "Remote", salary: "$130k - $165k", score: 74, hoursAgo: 150 },
  { company: "Retool", title: "Software Engineer, Product", location: "San Francisco, CA", salary: "$160k - $210k", score: null, hoursAgo: 160 },
  { company: "Twilio", title: "Senior Frontend Engineer", location: "Denver, CO", salary: "$140k - $180k", score: 38, hoursAgo: 190 },
  { company: "Asana", title: "Product Engineer, Web", location: "San Francisco, CA", salary: "$155k - $200k", score: 86, hoursAgo: 230 },
  { company: "Mercury", title: "Frontend Engineer", location: "Remote, US", salary: "$150k - $190k", score: 65, hoursAgo: 300 },
  { company: "Canva", title: "Frontend Engineer, Editor", location: "Remote", salary: "$140k - $175k", score: 52, hoursAgo: 420 },
];

const HOUR = 60 * 60 * 1000;

export function getMockJobs(now: Date): Job[] {
  return SEEDS.map((seed, index) => {
    const foundAt = new Date(now.getTime() - seed.hoursAgo * HOUR).toISOString();
    return {
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      user_id: "mock-user",
      run_id: null,
      source: "search",
      adzuna_id: null,
      source_url: null,
      external_apply_url: null,
      title: seed.title,
      company: seed.company,
      location: seed.location,
      salary: seed.salary,
      job_type: "fulltime",
      description: null,
      about_role: null,
      responsibilities: [],
      requirements: [],
      nice_to_have: [],
      benefits: [],
      about_company: null,
      match_score: seed.score,
      match_reason: null,
      matched_skills: [],
      missing_skills: [],
      company_research: null,
      found_at: foundAt,
      updated_at: foundAt,
    };
  });
}
