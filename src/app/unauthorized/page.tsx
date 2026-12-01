import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Unauthorized",
};

export default function UnauthorizedPage() {
  return (
    <AuthShell
      badge="Access denied"
      title="You don’t have access to this page"
      description="Your account does not have permission to view this page."
      footer={<>If you think this is a mistake, please contact the salon.</>}
    >
      <div className="rounded-2xl border border-red-100 bg-red-50/60 p-5">
        <span className="grid size-10 place-items-center rounded-full bg-white text-red-600 shadow-sm">
          <ShieldAlert className="size-5" />
        </span>
        <p className="mt-4 text-sm leading-relaxed text-purple-800">
          This area is restricted to a different role. If you need access, sign
          in with the correct account or return to a page you have permission to
          view.
        </p>
      </div>

      <Button asChild className="mt-6 w-full rounded-full">
        <Link href="/">Back to home</Link>
      </Button>
    </AuthShell>
  );
}
