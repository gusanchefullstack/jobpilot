import { Suspense } from "react";

import { requireUser } from "@/lib/auth";

type Props = {
  title: string;
  feature: string;
};

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-6 shadow-sm">
      <h1 className="text-base font-semibold text-text-primary">{title}</h1>
      {children}
    </section>
  );
}

async function SignedInContent({ feature }: { feature: string }) {
  const user = await requireUser();
  return (
    <>
      <p className="mt-1 text-sm font-medium text-text-primary">Signed in as {user.email}</p>
      <p className="mt-1 text-xs text-text-muted">Full page coming in Feature {feature}.</p>
    </>
  );
}

// Temporary stand-in for protected pages until their feature is built.
export function PagePlaceholder({ title, feature }: Props) {
  return (
    <Card title={title}>
      <Suspense fallback={<p className="mt-1 text-xs text-text-muted">Loading…</p>}>
        <SignedInContent feature={feature} />
      </Suspense>
    </Card>
  );
}
