"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LogOut } from "lucide-react";
import posthog from "posthog-js";

import { signOut } from "@/actions/auth";
import { Logo } from "@/components/layout/Logo";
import { insforge } from "@/lib/insforge-client";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/find-jobs", label: "Find Jobs" },
  { href: "/profile", label: "Profile" },
];

const START_BUTTON =
  "col-start-3 justify-self-end rounded-md bg-text-slate px-4 py-2.5 text-sm font-medium text-accent-foreground shadow-sm transition-colors hover:bg-overlay-dark";

type Props = {
  // "public" — marketing pages (homepage, login). "app" — signed-in pages.
  variant?: "public" | "app";
};

export function Navbar({ variant = "public" }: Props) {
  useEffect(() => {
    if (variant !== "app") return;

    void insforge.auth
      .getCurrentUser()
      .then(({ data }) => {
        const user = data.user;
        if (!user) return;

        posthog.identify(user.id, {
          email: user.email,
          ...(user.profile?.name ? { name: user.profile.name } : {}),
        });
      })
      .catch(() => {});
  }, [variant]);

  return (
    <header className="w-full border-b border-border bg-surface">
      <div className="mx-auto grid h-16 max-w-360 grid-cols-[1fr_auto_1fr] items-center px-6 lg:px-20">
        <Logo preload />

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-text-dark transition-colors hover:text-accent"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {variant === "app" ? (
          <form
            action={signOut}
            className="col-start-3 justify-self-end"
            onSubmit={() => {
              posthog.capture("user_logged_out");
              posthog.reset();
            }}
          >
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary shadow-sm transition-colors hover:bg-surface-secondary"
            >
              <LogOut aria-hidden className="size-4" />
              Sign out
            </button>
          </form>
        ) : (
          <Link href="/login" className={START_BUTTON}>
            Start for free
          </Link>
        )}
      </div>
    </header>
  );
}
