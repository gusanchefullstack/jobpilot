"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";
import posthog from "posthog-js";
import type { ComponentType, SVGProps } from "react";

import { signInWithProvider } from "@/actions/auth";
import { GitHubIcon } from "@/components/icons/GitHubIcon";
import { GoogleIcon } from "@/components/icons/GoogleIcon";
import type { OAuthProvider } from "@/lib/auth-constants";

const PROVIDERS: {
  id: OAuthProvider;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}[] = [
  { id: "google", label: "Continue with Google", Icon: GoogleIcon },
  { id: "github", label: "Continue with GitHub", Icon: GitHubIcon },
];

function ProviderButtons() {
  const { pending, data } = useFormStatus();
  const pendingProvider = pending ? data?.get("provider") : null;

  return PROVIDERS.map(({ id, label, Icon }) => {
    const isPending = pendingProvider === id;
    return (
      <button
        key={id}
        type="submit"
        name="provider"
        value={id}
        disabled={pending}
        aria-busy={isPending}
        onClick={() => posthog.capture("oauth_sign_in_started", { provider: id })}
        className="inline-flex h-11 w-full items-center justify-center gap-3 rounded-md border border-border bg-surface px-4 text-sm font-medium text-text-primary shadow-sm transition-colors hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <LoaderCircle aria-hidden className="size-5 animate-spin" />
        ) : (
          <Icon className="size-5" />
        )}
        {isPending ? "Redirecting…" : label}
      </button>
    );
  });
}

export function OAuthButtons() {
  return (
    <form action={signInWithProvider} className="flex flex-col gap-3">
      <ProviderButtons />
    </form>
  );
}
