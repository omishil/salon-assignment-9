import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CUSTOMER_DASHBOARD } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Payment canceled",
};

export default async function CancelPage({
  searchParams,
}: {
  searchParams: Promise<{ appointmentId?: string }>;
}) {
  const { appointmentId } = await searchParams;
  const retryAppointmentId =
    typeof appointmentId === "string" &&
    /^[0-9a-fA-F]{24}$/.test(appointmentId)
      ? appointmentId
      : null;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <XCircle className="size-6" />
      </span>
      <h1 className="font-display text-2xl font-semibold text-purple-950">
        Payment canceled
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-purple-700">
        No charge was made and your appointment is still waiting for payment. You
        can try again whenever you are ready.
      </p>

      <div className="mt-3 flex w-full max-w-sm flex-col gap-2 sm:flex-row sm:justify-center">
        {retryAppointmentId ? (
          <form
            action="/api/checkout_sessions"
            method="post"
            className="w-full sm:w-auto"
          >
            <input
              type="hidden"
              name="appointmentId"
              value={retryAppointmentId}
            />
            <Button type="submit" className="w-full sm:w-auto">
              <CreditCard className="size-4" />
              Try payment again
            </Button>
          </form>
        ) : null}
        <Button asChild className="w-full sm:w-auto">
          <Link href={`${CUSTOMER_DASHBOARD}?view=bookings`}>
            Go to my bookings
          </Link>
        </Button>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <Link href="/services">Browse services</Link>
        </Button>
      </div>
    </main>
  );
}
