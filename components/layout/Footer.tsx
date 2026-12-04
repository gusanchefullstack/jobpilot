import Link from "next/link";

import { Logo } from "@/components/layout/Logo";

const FOOTER_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "#", label: "Privacy Policy" },
  { href: "#", label: "Terms & Condition" },
];

export function Footer() {
  return (
    <footer className="flex flex-col items-center justify-between gap-6 px-6 py-12 sm:flex-row lg:px-10">
      <Logo />

      <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
        {FOOTER_LINKS.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="text-base text-text-dark transition-colors hover:text-accent"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
