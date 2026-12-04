import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BadgeCheck, XCircle, type LucideIcon } from "lucide-react";

import {
  paymentStatusStyles,
  StatusBadge,
} from "@/components/dashboard/shared/appointment-badges";
import { Button } from "@/components/ui/button";
import { requireActiveUser } from "@/lib/auth-guards";
import { authfetch } from "@/lib/auth-fetch";
import { CUSTOMER_DASHBOARD } from "@/lib/routes";
import { stripe } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Payment status",
};

const API_URL = process.env.SALON_API_URL ?? "http://localhost:5000";

type PaymentStatusResponse = {
  success?: boolean;
  status?: "paid" | "pending";
  pending?: boolean;
};

function formatAmount(amount: number | null, currency: string | null) {
  if (amount === null || !currency) {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

async function fetchPaymentStatus(
  sessionId: string,
): Promise<"paid" | "pending" | "unknown"> {
  try {
    const response = await authfetch(`${API_URL}/payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sessionId }),
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => null)) as
      | PaymentStatusResponse
      | null;

    if (!response.ok || !payload?.success) {
      return "unknown";
    }

    return payload.status === "paid" ? "paid" : "pending";
  } catch {
    return "unknown";
  }
}

function StatusScreen({
  title,
  description,
  icon: Icon = XCircle,
  tone = "error",
  children,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  tone?: "success" | "error";
  children?: ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <span
        className={`flex size-12 items-center justify-center rounded-full ${
          tone === "success"
            ? "bg-emerald-50 text-emerald-600"
            : "bg-rose-50 text-rose-600"
        }`}
      >
        <Icon className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold text-purple-950">{title}</h1>
      <p className="max-w-md text-sm leading-relaxed text-purple-700">
        {description}
      </p>
      {children}
    </main>
  );
}

export default async function SuccessPage({
  searchParams,
}: PageProps<"/success">) {
  const { canceled, session_id } = await searchParams;

  if (canceled) {
    return (
      <StatusScreen
        title="Payment canceled"
        description="No charge was made. You can try again whenever you're ready."
      />
    );
  }

  if (!session_id || Array.isArray(session_id)) {
    return (
      <StatusScreen
        title="Missing checkout session"
        description="Please provide a valid session_id (cs_test_...)."
      />
    );
  }

  let checkoutSession;

  try {
    checkoutSession = await stripe.checkout.sessions.retrieve(session_id, {
      expand: ["line_items", "payment_intent"],
    });
  } catch {
    return (
      <StatusScreen
        title="We couldn't verify this payment"
        description="The checkout session is invalid or is no longer available."
      />
    );
  }

  if (checkoutSession.status === "open") {
    redirect("/");
  }

  if (checkoutSession.status !== "complete") {
    return (
      <StatusScreen
        title="This checkout session has expired"
        description="Please start a new checkout to complete your payment."
      />
    );
  }

  // Validate the signed-in user before recording the payment.
  const authSession = await requireActiveUser();
  const metadata = checkoutSession.metadata ?? {};

  if (metadata.userId && metadata.userId !== authSession.user.id) {
    return (
      <StatusScreen
        title="Payment not found for this account"
        description="This payment session does not belong to the signed-in user."
      />
    );
  }

  const paymentState = await fetchPaymentStatus(checkoutSession.id);

  const email =
    checkoutSession.customer_details?.email ??
    metadata.userEmail ??
    authSession.user.email;

  const amount = formatAmount(
    checkoutSession.amount_total,
    checkoutSession.currency,
  );

  const isPaid =
    checkoutSession.payment_status === "paid" ||
    checkoutSession.payment_status === "no_payment_required";
  const paymentLabel = isPaid ? "Paid" : "Unpaid";
  const lineItems = checkoutSession.line_items?.data ?? [];

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-12 sm:px-6">
      <section className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <BadgeCheck className="size-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-purple-950 sm:text-3xl">
            Payment successful
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-purple-700/70">
            We appreciate your business! A confirmation email will be sent to{" "}
            <span className="font-semibold text-purple-900">{email}</span>.
          </p>
          <div className="mt-4">
            <StatusBadge status={paymentLabel} styles={paymentStatusStyles} />
          </div>
        </div>

        <dl className="mt-6 divide-y divide-purple-50 border-t border-purple-100 text-sm">
          <div className="flex items-center justify-between gap-3 py-3">
            <dt className="text-purple-700/70">Checkout status</dt>
            <dd className="font-semibold capitalize text-purple-950">
              {checkoutSession.status}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-3">
            <dt className="text-purple-700/70">Payment status</dt>
            <dd>
              <StatusBadge
                status={paymentLabel}
                styles={paymentStatusStyles}
              />
            </dd>
          </div>
          {amount ? (
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-purple-700/70">Total paid</dt>
              <dd className="font-semibold text-purple-950">{amount}</dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3 py-3">
            <dt className="text-purple-700/70">Reference</dt>
            <dd className="max-w-[60%] truncate text-right text-xs font-medium text-purple-700">
              {checkoutSession.id}
            </dd>
          </div>
        </dl>

        {lineItems.length ? (
          <div className="mt-5 rounded-xl bg-purple-50/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-400">
              Items
            </p>
            <ul className="mt-2 space-y-1.5">
              {lineItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-sm text-purple-900"
                >
                  <span>{item.description}</span>
                  <span className="font-medium">
                    {formatAmount(
                      item.amount_total,
                      checkoutSession.currency,
                    ) ?? "—"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {paymentState === "pending" ? (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-700">
            Payment received. We&apos;re finalizing your booking — it will show
            as paid once our payment webhook finishes.{" "}
            <Link
              href={`/success?session_id=${checkoutSession.id}`}
              className="font-semibold underline underline-offset-2"
            >
              Refresh status
            </Link>
          </p>
        ) : paymentState === "unknown" ? (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-700">
            We couldn&apos;t confirm your booking status automatically. Refresh
            this page to try again.
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button asChild className="w-full sm:w-auto">
            <Link href={CUSTOMER_DASHBOARD}>Go to my bookings</Link>
          </Button>
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href="/services">Book another service</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
