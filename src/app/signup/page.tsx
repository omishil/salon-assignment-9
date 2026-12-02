import type { Metadata } from "next";
import Link from "next/link";

import AuthShell from "@/components/auth/AuthShell";
import SignUpForm from "@/components/auth/sign-up-form";
import { getSafeRedirectPath } from "@/lib/redirect";

export const metadata: Metadata = {
  title: "Create Account",
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string | string[] }>;
}) {
  const { redirectTo: redirectToParam } = await searchParams;
  const redirectTo = getSafeRedirectPath(redirectToParam);
  const signInHref = redirectTo
    ? `/signin?redirectTo=${encodeURIComponent(redirectTo)}`
    : "/signin";

  return (
    <AuthShell
      badge="Get started"
      title="Create your account"
      description="Join SalonBook and book your next appointment in just a few taps."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={signInHref}
            className="font-semibold text-purple-700 underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm redirectTo={redirectTo} />
    </AuthShell>
  );
}
