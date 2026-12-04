import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CalendarDays,
  CircleAlert,
  LayoutDashboard,
  Sparkles,
  UserRound,
} from "lucide-react";

import type { Appointment } from "@/components/dashboard/shared/appointment-badges";
import AppointmentSummaryCards from "@/components/dashboard/customer/appointment-summary-cards";
import BookingsTable from "@/components/dashboard/customer/bookings-table";
import ProfilePanel from "@/components/dashboard/shared/profile-panel";
import { requireActiveUser } from "@/lib/auth-guards";
import { authfetch } from "@/lib/auth-fetch";
import { toProfileUser } from "@/lib/profile-user";
import { ADMIN_DASHBOARD, CUSTOMER_DASHBOARD } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Dashboard",
};

const API_URL = process.env.SALON_API_URL ?? "http://localhost:5000";

const sidebarLinks = [
  {
    label: "Overview",
    icon: LayoutDashboard,
    key: "overview",
    href: CUSTOMER_DASHBOARD,
  },
  {
    label: "My Bookings",
    icon: CalendarDays,
    key: "bookings",
    href: `${CUSTOMER_DASHBOARD}?view=bookings`,
  },
  {
    label: "Profile",
    icon: UserRound,
    key: "profile",
    href: `${CUSTOMER_DASHBOARD}?view=profile`,
  },
];

const paymentErrorMessages: Record<string, string> = {
  "customer-only": "Only customers can pay for appointments.",
  "invalid-appointment":
    "We could not identify that appointment. Please open My Bookings and try again.",
  "appointment-not-found":
    "That appointment no longer exists. Please choose another confirmed appointment.",
  "appointment-forbidden":
    "You can only pay for your own appointments.",
  "appointment-not-confirmed":
    "Only confirmed appointments can be paid. Please wait for the salon to confirm it.",
  "appointment-already-paid": "This appointment has already been paid.",
  "appointment-unavailable":
    "We could not load your appointments. Please try again in a moment.",
  "invalid-amount":
    "This appointment does not have a valid amount. Please contact the salon.",
  "checkout-failed":
    "We could not start the payment. Please try again.",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; paymentError?: string }>;
}) {
  const { view, paymentError } = await searchParams;
  const activeView =
    view === "bookings" || view === "profile" ? view : "overview";
  const paymentErrorMessage = paymentError
    ? paymentErrorMessages[paymentError] ??
      "We could not start the payment. Please try again."
    : null;

  const session = await requireActiveUser();

  if (session.user.role === "admin") {
    redirect(ADMIN_DASHBOARD);
  }

  const profileUser = toProfileUser(session);

  let appointments: Appointment[] = [];

  try {
    if (session?.user?.id) {
      const response = await authfetch(
        `${API_URL}/appointments?userId=${encodeURIComponent(session.user.id)}`,
        { cache: "no-store" },
      );

      if (response.ok) {
        const payload = (await response.json()) as {
          success: boolean;
          data: Appointment[];
        };
        appointments = payload.data ?? [];
      }
    }
  } catch {
    appointments = [];
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 md:flex-row lg:px-8">
      <aside className="w-full shrink-0 md:w-60">
        <div className="rounded-2xl border border-purple-100 bg-white p-3 shadow-sm">
          <div className="px-3 pb-3 pt-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-400">
              Account
            </p>
            <p className="mt-1 text-sm font-semibold text-purple-950">
              Customer dashboard
            </p>
          </div>

          <nav className="flex flex-col gap-1">
            {sidebarLinks.map(({ label, icon: Icon, key, href }) => {
              const className =
                key === activeView
                  ? "flex items-center gap-3 rounded-xl bg-purple-900 px-3 py-2.5 text-sm font-semibold text-white shadow-sm shadow-purple-900/20"
                  : "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-purple-800 transition hover:bg-purple-50 hover:text-purple-950";

              return (
                <Link key={label} href={href} className={className}>
                  <Icon className="size-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <section className="flex-1 space-y-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-xs font-medium tracking-wide text-purple-700">
            <Sparkles className="size-3.5" />
            Customer dashboard
          </span>
          <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight text-purple-950 sm:text-4xl">
            Welcome back
            {session?.user?.name ? `, ${session.user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-purple-700/70">
            Manage your upcoming appointments and explore new services.
          </p>
        </div>

        {paymentErrorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700"
          >
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
            <p>{paymentErrorMessage}</p>
          </div>
        ) : null}

        {activeView === "bookings" ? (
          <BookingsTable
            appointments={appointments}
            apiUrl={API_URL}
            token={session.session.token}
          />
        ) : activeView === "profile" ? (
          <ProfilePanel user={profileUser} />
        ) : (
          <AppointmentSummaryCards appointments={appointments} />
        )}
      </section>
    </main>
  );
}
