import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Scissors,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type StatCard = {
  label: string;
  value: number | string | null;
  detail?: string;
  icon: LucideIcon;
  iconClassName: string;
};

function formatAmount(amountCents: number | null, currency = "USD") {
  if (amountCents === null) return "—";

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amountCents / 100);
  } catch {
    return `${(amountCents / 100).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency.toUpperCase()}`;
  }
}

export type AdminOverviewProps = {
  stats: {
    totalCustomers: number | null;
    activeServices: number | null;
    totalAppointments: number | null;
    pendingAppointments: number | null;
    confirmedAppointments: number | null;
    successfulPayments: number | null;
    totalRevenueCents: number | null;
    revenueCurrency: string | null;
  };
  unavailable: {
    customers: boolean;
    services: boolean;
    appointments: boolean;
    transactions: boolean;
  };
};

export default function AdminOverview({ stats, unavailable }: AdminOverviewProps) {
  const statCards: StatCard[] = [
    {
      label: "Total Registered Customers",
      value: stats.totalCustomers,
      icon: Users,
      iconClassName: "bg-purple-50 text-purple-700",
      detail: unavailable.customers ? "Unavailable" : undefined,
    },
    {
      label: "Total Active Services",
      value: stats.activeServices,
      icon: Scissors,
      iconClassName: "bg-sky-50 text-sky-700",
      detail: unavailable.services ? "Unavailable" : undefined,
    },
    {
      label: "Total Appointment Requests",
      value: stats.totalAppointments,
      icon: CalendarDays,
      iconClassName: "bg-violet-50 text-violet-700",
      detail: unavailable.appointments ? "Unavailable" : undefined,
    },
    {
      label: "Pending Appointments",
      value: stats.pendingAppointments,
      icon: Clock3,
      iconClassName: "bg-amber-50 text-amber-700",
      detail: unavailable.appointments ? "Unavailable" : undefined,
    },
    {
      label: "Confirmed Appointments",
      value: stats.confirmedAppointments,
      icon: CheckCircle2,
      iconClassName: "bg-emerald-50 text-emerald-700",
      detail: unavailable.appointments ? "Unavailable" : undefined,
    },
    {
      label: "Total Successful Payments",
      value: stats.successfulPayments,
      icon: Wallet,
      iconClassName: "bg-rose-50 text-rose-700",
      detail:
        stats.totalRevenueCents !== null
          ? formatAmount(stats.totalRevenueCents, stats.revenueCurrency ?? "USD")
          : unavailable.transactions
            ? "Unavailable"
            : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {statCards.map(({ label, value, detail, icon: Icon, iconClassName }) => (
        <div
          key={label}
          className="rounded-xl border border-purple-100 bg-white p-3 shadow-sm sm:p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-medium leading-snug text-purple-700/70 sm:text-xs">
              {label}
            </p>
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-lg sm:size-8 ${iconClassName}`}
            >
              <Icon className="size-3.5 sm:size-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold text-purple-950 sm:text-3xl">
            {value === null ? "—" : value}
          </p>
          {detail ? <p className="mt-1 text-xs text-purple-500">{detail}</p> : null}
        </div>
      ))}
    </div>
  );
}
