import type { Metadata } from "next";
import Link from "next/link";
import { Ban } from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Account blocked",
};

export default function BlockedPage() {
  return (
    <AuthShell
      badge="Account blocked"
      title="Your account has been blocked"
      description="You can no longer access dashboards, bookings, or appointment actions."
      footer={
        <>
          If you believe this is an error, please contact the salon.
        </>
      }
    >
      <div className="rounded-2xl border border-red-100 bg-red-50/60 p-5">
        <span className="grid size-10 place-items-center rounded-full bg-white text-red-600 shadow-sm">
          <Ban className="size-5" />
        </span>
        <p className="mt-4 text-sm leading-relaxed text-purple-800">
          Your account was blocked by an administrator. Any active sessions
          were ended, and new sign-ins are blocked until your account is
          unblocked.
        </p>
      </div>

      <Button asChild className="mt-6 w-full rounded-full">
        <Link href="/">Back to home</Link>
      </Button>
    </AuthShell>
  );
}
