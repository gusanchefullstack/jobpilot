"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Search, User } from "lucide-react";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/find-jobs", label: "Find Jobs", icon: Search },
  { href: "/profile", label: "Profile", icon: User },
];

function isActive(pathname: string | null, href: string): boolean {
  return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
}

// Pure list — the Suspense fallback renders it with no active link.
export function NavLinkList({ pathname }: { pathname: string | null }) {
  return (
    <>
      {NAV_LINKS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-2 text-sm font-medium transition-colors hover:text-accent ${
              active ? "text-accent" : "text-text-dark"
            }`}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </Link>
        );
      })}
    </>
  );
}

// usePathname suspends while prerendering routes with unknown params (/find-jobs/[id]),
// so Navbar renders this inside <Suspense fallback={<NavLinkList pathname={null} />}>.
export function NavLinks() {
  return <NavLinkList pathname={usePathname()} />;
}
